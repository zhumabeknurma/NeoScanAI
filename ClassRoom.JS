/* Классы и контрольные: комнаты, сдача работ, Storage и защита. */

        // 15. РЕЖИМ «КЛАСС / КОНТРОЛЬНАЯ РАБОТА», STORAGE, СЕРВЕРНАЯ ЗАЩИТА И АНТИЧИТ
        // =========================================================================
        const ASSIGNMENT_IMAGES_BUCKET = 'assignment-images';
        const MAX_TASK_IMAGE_BYTES = 2 * 1024 * 1024; // 2 МБ

        const classroomState = {
            teacherRooms: [],
            activeRoomId: null,
            activeRoomMeta: null,
            activeSubmissions: [],
            draftTaskImageBlob: null,
            draftTaskPreviewUrl: null,
            studentRoom: null,
            examSessionId: null,
            studentQuestions: [],
            timerInterval: null,
            secondsLeft: 0,
            examLocked: false,
            examFinished: false,
            examLockStartedAt: 0,
            blurCheckTimeout: null,
            inStudentMode: false
        };

        let studentTelemetry = createEmptyTelemetry();
        let _examListenersActive = false;
        let _lastPasteWarnTs = 0;
        let _lastDevtoolsWarnTs = 0;

        function createEmptyTelemetry() {
            return {
                pasteBlockedCount: 0,
                tabSwitches: 0,
                devtoolsAttempts: 0,
                examFailed: false,
                failReason: ''
            };
        }

        function getSmoothServiceUrl() {
            const baseSbUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
            return `${baseSbUrl}/functions/v1/smooth-service`;
        }

        function isSafeImageSrc(src) {
            if (typeof src !== 'string') return false;
            const s = src.trim();
            return s.startsWith('https://') || s.startsWith('http://') || s.startsWith('data:image/') || s.startsWith('blob:');
        }

        function showPasteBlockedToast() {
            const now = Date.now();
            if (now - _lastPasteWarnTs < 1500) return;
            _lastPasteWarnTs = now;
            showToast('Вставка текста запрещена! Пишите решение вручную.', 'warning');
        }

        function showDevtoolsBlockedToast() {
            const now = Date.now();
            if (now - _lastDevtoolsWarnTs < 2000) return;
            _lastDevtoolsWarnTs = now;
            showToast('Инструменты разработчика заблокированы во время экзамена. Попытка зафиксирована.', 'warning');
        }

        // Жесткая блокировка вставки: только ручной ввод
        function lockManualInputOnly(el) {
            if (!el || el.dataset.manualLockAttached === '1') return;
            el.dataset.manualLockAttached = '1';
            el.dataset.lastValidValue = el.value || '';

            const blockEvent = (e) => {
                e.preventDefault();
                e.stopPropagation();
                studentTelemetry.pasteBlockedCount += 1;
                showPasteBlockedToast();
            };

            el.addEventListener('paste', blockEvent);
            el.addEventListener('drop', blockEvent);
            el.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'none';
            });

            el.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                showPasteBlockedToast();
            });

            el.addEventListener('keydown', (e) => {
                const isPasteKey = ((e.ctrlKey || e.metaKey) && (e.code === 'KeyV' || e.key.toLowerCase() === 'v'))
                    || (e.shiftKey && e.key === 'Insert');
                if (isPasteKey) {
                    blockEvent(e);
                }
            });

            el.addEventListener('beforeinput', (e) => {
                const blockedTypes = ['insertFromPaste', 'insertFromDrop', 'insertFromYank', 'insertFromPasteAsQuotation'];
                if (blockedTypes.includes(e.inputType)) {
                    blockEvent(e);
                }
            });

            el.addEventListener('input', () => {
                const prev = el.dataset.lastValidValue || '';
                const delta = el.value.length - prev.length;
                if (delta > 4) {
                    el.value = prev;
                    studentTelemetry.pasteBlockedCount += 1;
                    showPasteBlockedToast();
                    return;
                }
                el.dataset.lastValidValue = el.value;
            });
        }

        // --- БАЗОВАЯ ЗАЩИТА ОТ DEVTOOLS И АВТОПРОВАЛ ПРИ УХОДЕ СО ВКЛАДКИ ---
        function _onExamKeyDownGuard(e) {
            if (!classroomState.examLocked || classroomState.examFinished) return;

            const isF12 = e.key === 'F12' || e.code === 'F12';
            const isWinLinuxDevtools = e.ctrlKey && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code);
            const isMacDevtools = e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code);
            const isViewSource = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyU';

            if (isF12 || isWinLinuxDevtools || isMacDevtools || isViewSource) {
                e.preventDefault();
                e.stopPropagation();
                studentTelemetry.devtoolsAttempts += 1;
                showDevtoolsBlockedToast();
            }
        }

        function _onExamContextMenuGuard(e) {
            if (!classroomState.examLocked || classroomState.examFinished) return;
            e.preventDefault();
            showDevtoolsBlockedToast();
        }

        function _onExamVisibilityChange() {
            if (document.hidden && classroomState.examLocked && !classroomState.examFinished) {
                failStudentExam('Переход на другую вкладку браузера');
            }
        }

        function _onExamWindowBlur() {
            if (!classroomState.examLocked || classroomState.examFinished) return;
            if (Date.now() - classroomState.examLockStartedAt < 600) return;

            clearTimeout(classroomState.blurCheckTimeout);
            classroomState.blurCheckTimeout = setTimeout(() => {
                if (!document.hasFocus() && classroomState.examLocked && !classroomState.examFinished) {
                    failStudentExam('Переключение на другое окно / приложение');
                }
            }, 120);
        }

        function _onExamPageHide() {
            if (classroomState.examLocked && !classroomState.examFinished) {
                failStudentExam('Выход со страницы экзамена');
            }
        }

        function armExamAntiLeave() {
            disarmExamAntiLeave();
            classroomState.examLocked = true;
            classroomState.examFinished = false;
            classroomState.examLockStartedAt = Date.now();

            document.addEventListener('visibilitychange', _onExamVisibilityChange);
            window.addEventListener('blur', _onExamWindowBlur);
            window.addEventListener('pagehide', _onExamPageHide);
            window.addEventListener('keydown', _onExamKeyDownGuard, true);
            document.getElementById('student-exam-view')?.addEventListener('contextmenu', _onExamContextMenuGuard);
            _examListenersActive = true;

            const banner = document.getElementById('stu-anticheat-banner');
            if (banner) banner.classList.remove('hidden');
            lucide.createIcons();
        }

        function disarmExamAntiLeave() {
            classroomState.examLocked = false;
            clearTimeout(classroomState.blurCheckTimeout);
            if (!_examListenersActive) return;

            document.removeEventListener('visibilitychange', _onExamVisibilityChange);
            window.removeEventListener('blur', _onExamWindowBlur);
            window.removeEventListener('pagehide', _onExamPageHide);
            window.removeEventListener('keydown', _onExamKeyDownGuard, true);
            document.getElementById('student-exam-view')?.removeEventListener('contextmenu', _onExamContextMenuGuard);
            _examListenersActive = false;
        }

        function failStudentExam(reason) {
            if (classroomState.examFinished || !classroomState.studentRoom) return;
            studentTelemetry.tabSwitches += 1;
            studentTelemetry.examFailed = true;
            studentTelemetry.failReason = reason;
            submitStudentWork(true, { failed: true, failReason: reason });
        }

        // Расширяем открытие Личного кабинета: показываем панель преподавателя
        const _origOpenAccountEntry = openAccountEntry;
        openAccountEntry = async function() {
            await _origOpenAccountEntry();
            if (!currentUser) return;
            const role = currentProfile?.role || currentUser.user_metadata?.role || '';
            const isTeacher = role === 'Преподаватель';
            const section = document.getElementById('cab-teacher-section');
            const modalBox = document.querySelector('#cabinet-modal > div');
            if (section) section.classList.toggle('hidden', !isTeacher);
            if (modalBox) {
                modalBox.classList.toggle('max-w-2xl', isTeacher);
                modalBox.classList.toggle('max-w-md', !isTeacher);
            }
            if (isTeacher) {
                await loadTeacherRooms();
            }
            lucide.createIcons();
        };

        function generateRoomCode() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let code = '';
            const rnd = new Uint8Array(6);
            crypto.getRandomValues(rnd);
            for (let i = 0; i < 6; i++) code += chars[rnd[i] % chars.length];
            return code;
        }

        function openTaskImageLightbox(src) {
            if (!isSafeImageSrc(src)) return;
            const modal = document.getElementById('task-image-lightbox');
            const img = document.getElementById('task-image-lightbox-img');
            if (!modal || !img) return;
            img.src = src;
            modal.classList.remove('hidden');
            lucide.createIcons();
        }

        function closeTaskImageLightbox() {
            const modal = document.getElementById('task-image-lightbox');
            const img = document.getElementById('task-image-lightbox-img');
            if (modal) modal.classList.add('hidden');
            if (img) img.src = '';
        }

        function openTeacherRoomPhoto(e, idx) {
            if (e) e.stopPropagation();
            const room = classroomState.teacherRooms[idx];
            if (room?.task_image_url && isSafeImageSrc(room.task_image_url)) {
                openTaskImageLightbox(room.task_image_url);
            }
        }

        function compressImageToBlob(file, maxSide = 1280, quality = 0.80) {
            return new Promise((resolve, reject) => {
                const objectUrl = URL.createObjectURL(file);
                const img = new Image();

                img.onload = () => {
                    try {
                        let { width, height } = img;
                        if (width > maxSide || height > maxSide) {
                            const scale = maxSide / Math.max(width, height);
                            width = Math.max(1, Math.round(width * scale));
                            height = Math.max(1, Math.round(height * scale));
                        }

                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) throw new Error('Canvas 2D контекст недоступен');

                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, width, height);
                        ctx.drawImage(img, 0, 0, width, height);

                        canvas.toBlob(blob => {
                            URL.revokeObjectURL(objectUrl);
                            if (!blob) return reject(new Error('Не удалось сжать изображение'));
                            resolve(blob);
                        }, 'image/jpeg', quality);
                    } catch (e) {
                        URL.revokeObjectURL(objectUrl);
                        reject(e);
                    }
                };

                img.onerror = () => {
                    URL.revokeObjectURL(objectUrl);
                    reject(new Error('Не удалось декодировать изображение'));
                };

                img.src = objectUrl;
            });
        }

        async function attachRoomTaskPhotoFile(file) {
            if (!file) return;
            if (!file.type || !file.type.startsWith('image/')) {
                return showToast('Выберите изображение (PNG, JPG, WEBP)', 'warning');
            }
            try {
                let blob = await compressImageToBlob(file, 1280, 0.80);
                if (blob.size > MAX_TASK_IMAGE_BYTES) {
                    blob = await compressImageToBlob(file, 1024, 0.62);
                }
                if (blob.size > MAX_TASK_IMAGE_BYTES) {
                    return showToast('Изображение превышает лимит 2 МБ даже после сжатия', 'warning');
                }

                if (classroomState.draftTaskPreviewUrl) {
                    URL.revokeObjectURL(classroomState.draftTaskPreviewUrl);
                }
                const previewUrl = URL.createObjectURL(blob);
                classroomState.draftTaskImageBlob = blob;
                classroomState.draftTaskPreviewUrl = previewUrl;

                const wrap = document.getElementById('room-create-photo-preview-wrap');
                const img = document.getElementById('room-create-photo-preview');
                const info = document.getElementById('room-create-photo-info');
                if (img) img.src = previewUrl;
                if (info) {
                    info.textContent = `${file.name || 'Скриншот'} • ${formatBytes(blob.size)} (Storage)`;
                }
                if (wrap) wrap.classList.remove('hidden');
                lucide.createIcons();
                showToast('Фото задания подготовлено к загрузке в Storage', 'success');
            } catch (err) {
                showToast(`Не удалось обработать фото: ${err.message}`, 'warning');
            }
        }

        function handleRoomTaskPhotoChange(e) {
            const file = e.target.files?.[0];
            if (file) attachRoomTaskPhotoFile(file);
            e.target.value = '';
        }

        function clearRoomTaskPhoto() {
            if (classroomState.draftTaskPreviewUrl) {
                URL.revokeObjectURL(classroomState.draftTaskPreviewUrl);
            }
            classroomState.draftTaskImageBlob = null;
            classroomState.draftTaskPreviewUrl = null;
            const input = document.getElementById('room-create-photo');
            const wrap = document.getElementById('room-create-photo-preview-wrap');
            const img = document.getElementById('room-create-photo-preview');
            if (input) input.value = '';
            if (img) img.src = '';
            if (wrap) wrap.classList.add('hidden');
        }

        async function uploadRoomTaskPhotoToStorage(blob) {
            if (!sb || !currentUser || !blob) return { url: null, path: null };
            const fileId = typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
            const storagePath = `${currentUser.id}/${fileId}.jpg`;

            const { error: uploadErr } = await sb.storage
                .from(ASSIGNMENT_IMAGES_BUCKET)
                .upload(storagePath, blob, {
                    contentType: 'image/jpeg',
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadErr) {
                throw new Error(`Ошибка загрузки фото в Storage: ${uploadErr.message}`);
            }

            const { data: pubData } = sb.storage
                .from(ASSIGNMENT_IMAGES_BUCKET)
                .getPublicUrl(storagePath);

            if (!pubData?.publicUrl) {
                await sb.storage.from(ASSIGNMENT_IMAGES_BUCKET).remove([storagePath]).catch(() => {});
                throw new Error('Не удалось получить URL загруженного изображения');
            }

            return { url: pubData.publicUrl, path: storagePath };
        }

        async function createAssignmentRoom(e) {
            e.preventDefault();
            if (!sb || !currentUser) return showToast('Войдите в аккаунт преподавателя', 'warning');

            const titleEl = document.getElementById('room-create-title');
            const taskEl = document.getElementById('room-create-task');
            const title = titleEl.value.trim();
            const taskDescription = (taskEl?.value || '').trim();
            const timeLimit = parseInt(document.getElementById('room-create-timer').value, 10) || 3;
            const btn = document.getElementById('room-create-btn');
            if (!title) return;

            btn.disabled = true;
            let uploadedPath = null;
            try {
                let taskImageUrl = null;
                if (classroomState.draftTaskImageBlob) {
                    const uploaded = await uploadRoomTaskPhotoToStorage(classroomState.draftTaskImageBlob);
                    taskImageUrl = uploaded.url;
                    uploadedPath = uploaded.path;
                }

                const room_code = generateRoomCode();
                const payload = {
                    teacher_id: currentUser.id,
                    title,
                    room_code,
                    time_limit_minutes: timeLimit,
                    task_description: taskDescription || null,
                    task_image_url: taskImageUrl
                };

                const { error } = await sb.from('assignments').insert(payload);
                if (error) {
                    if (uploadedPath) {
                        await sb.storage.from(ASSIGNMENT_IMAGES_BUCKET).remove([uploadedPath]).catch(() => {});
                    }
                    throw error;
                }

                titleEl.value = '';
                if (taskEl) taskEl.value = '';
                clearRoomTaskPhoto();
                showToast(`Комната создана! Код: ${room_code}`, 'success');
                await loadTeacherRooms();
            } catch (err) {
                showToast(`Ошибка создания комнаты: ${err.message}`, 'warning');
            } finally {
                btn.disabled = false;
            }
        }

        async function loadTeacherRooms() {
            if (!sb || !currentUser) return;
            const listEl = document.getElementById('teacher-rooms-list');
            const { data, error } = await sb
                .from('assignments')
                .select('*')
                .eq('teacher_id', currentUser.id)
                .order('created_at', { ascending: false });

            if (error) {
                listEl.innerHTML = `<div class="text-rose-600 text-[11px]">Ошибка загрузки: ${escapeHtml(error.message)}</div>`;
                return;
            }

            classroomState.teacherRooms = data || [];
            if (!classroomState.teacherRooms.length) {
                listEl.innerHTML = `<div class="text-[11px] text-slate-400 dark:text-zinc-500 py-2">Комнат пока нет. Создайте первую выше.</div>`;
                return;
            }

            listEl.innerHTML = classroomState.teacherRooms.map((r, idx) => {
                const activeCls = classroomState.activeRoomId === r.id
                    ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-500/10'
                    : 'border-[#E2E8F0] dark:border-obsidian-border bg-white dark:bg-obsidian-bg';
                const rawTask = (r.task_description || '').trim();
                const taskPreview = rawTask.length > 140 ? rawTask.slice(0, 140) + '…' : rawTask;
                const hasTaskImage = isSafeImageSrc(r.task_image_url || '');
                return `
                    <div class="p-2.5 rounded-xl border ${activeCls} flex flex-wrap items-start justify-between gap-2">
                        <div class="min-w-0 cursor-pointer flex-1" onclick="loadRoomSubmissions('${r.id}', '${escapeHtml(r.title)}', '${escapeHtml(r.room_code)}')">
                            <div class="font-semibold text-slate-900 dark:text-zinc-100 truncate">${escapeHtml(r.title)}</div>
                            <div class="text-[10px] text-slate-500 dark:text-zinc-400 font-mono">Код: <strong class="text-indigo-600 dark:text-indigo-400">${escapeHtml(r.room_code)}</strong> • ${r.time_limit_minutes || 3} мин</div>
                            ${taskPreview ? `<div class="mt-1.5 text-[11px] text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-obsidian-panel/70 border border-slate-200/70 dark:border-obsidian-border rounded-lg px-2 py-1 leading-snug"><span class="font-semibold text-indigo-600 dark:text-indigo-400">Задание:</span> ${escapeHtml(taskPreview)}</div>` : ''}
                            ${hasTaskImage ? `<div class="mt-1.5 flex items-center gap-2"><button type="button" onclick="openTeacherRoomPhoto(event, ${idx})" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition"><i data-lucide="image" class="w-3 h-3"></i> Фото задания (просмотр)</button></div>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="copyRoomLink('${escapeHtml(r.room_code)}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-panel hover:bg-slate-200 dark:hover:bg-zinc-800 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 flex items-center gap-1 transition" title="Копировать ссылку ?room=${escapeHtml(r.room_code)}">
                                <i data-lucide="link" class="w-3 h-3"></i> Ссылка
                            </button>
                            <button type="button" onclick="loadRoomSubmissions('${r.id}', '${escapeHtml(r.title)}', '${escapeHtml(r.room_code)}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition">Работы</button>
                        </div>
                    </div>
                `;
            }).join('');
            lucide.createIcons();
        }

        async function copyRoomLink(code) {
            const url = `${getBaseSiteUrl()}?room=${encodeURIComponent(code)}`;
            const ok = await reliableCopy(url);
            showToast(ok ? `Ссылка скопирована: ?room=${code}` : url, ok ? 'success' : 'info');
        }

        async function loadRoomSubmissions(roomId, title, code) {
            if (!sb) return;
            classroomState.activeRoomId = roomId;
            classroomState.activeRoomMeta = { id: roomId, title, code };
            const panel = document.getElementById('teacher-submissions-panel');
            const tbody = document.getElementById('teacher-submissions-tbody');
            panel.classList.remove('hidden');
            document.getElementById('teacher-submissions-title').textContent = `Работы: ${title} (${code})`;
            tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-center text-slate-400">Загрузка...</td></tr>`;

            const { data, error } = await sb
                .from('submissions')
                .select('*')
                .eq('assignment_id', roomId)
                .order('created_at', { ascending: false });

            if (error) {
                tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-center text-rose-600">${escapeHtml(error.message)}</td></tr>`;
                return;
            }

            classroomState.activeSubmissions = data || [];
            document.getElementById('teacher-submissions-count').textContent = classroomState.activeSubmissions.length;

            if (!classroomState.activeSubmissions.length) {
                tbody.innerHTML = `<tr><td colspan="6" class="py-4 text-center text-slate-400">Сданных работ пока нет</td></tr>`;
                return;
            }

            tbody.innerHTML = classroomState.activeSubmissions.map((s, idx) => {
                const ai = Number(s.ai_probability) || 0;
                const aiCls = ai >= 65 ? 'text-rose-600 dark:text-rose-400' : (ai >= 36 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400');

                const failRecord = Array.isArray(s.defense_answers)
                    ? s.defense_answers.find(a => a && (a.failed || a.question === '__EXAM_FAILED__'))
                    : null;
                const isFailed = Boolean(s.telemetry?.examFailed || failRecord);
                const failReason = s.telemetry?.failReason || failRecord?.answer || 'Выход со вкладки';
                const pasteTries = Number(s.telemetry?.pasteBlockedCount || 0);
                const devtoolsTries = Number(s.telemetry?.devtoolsAttempts || 0);
                const codeTampered = Boolean(s.telemetry?.codeTampered);

                const rowCls = isFailed
                    ? 'bg-rose-50/70 dark:bg-rose-500/10 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                    : 'hover:bg-slate-50/70 dark:hover:bg-obsidian-panel/50';

                const warnings = [];
                if (pasteTries > 0) warnings.push(`Вставка: ${pasteTries}`);
                if (devtoolsTries > 0) warnings.push(`DevTools: ${devtoolsTries}`);
                if (codeTampered) warnings.push('Подмена кода');

                const statusHtml = isFailed
                    ? `<span class="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-[10px] font-bold">ПРОВАЛЕН</span>
                       <div class="text-[10px] text-rose-600 dark:text-rose-400 mt-0.5 leading-tight">${escapeHtml(failReason)}</div>`
                    : `<span class="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold">Сдано</span>
                       ${warnings.length ? `<div class="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">${escapeHtml(warnings.join(' • '))}</div>` : ''}`;

                return `
                    <tr class="${rowCls}">
                        <td class="py-2 px-2.5 font-medium text-slate-900 dark:text-zinc-100">${escapeHtml(s.student_name)}</td>
                        <td class="py-2 px-2 text-slate-600 dark:text-zinc-300">${escapeHtml(s.student_group || '—')}</td>
                        <td class="py-2 px-2 font-mono font-bold ${aiCls}">${ai}%</td>
                        <td class="py-2 px-2 font-mono font-semibold ${isFailed ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-zinc-200'}">${isFailed ? '0/3' : `${escapeHtml(s.defense_score ?? 0)}/3`}</td>
                        <td class="py-2 px-2">${statusHtml}</td>
                        <td class="py-2 px-2.5 text-right">
                            <div class="inline-flex flex-wrap justify-end gap-1">
                                <button type="button" onclick="openTeacherFeedbackModal(${idx})" class="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-semibold transition">${s.teacher_feedback ? 'Изменить отзыв' : 'Прокомментировать'}</button>
                                <button type="button" onclick="openSubmissionInEditor(${idx})" class="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-semibold transition">Открыть код</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        }


        let activeFeedbackSubmissionId = null;

        function openTeacherFeedbackModal(idx) {
            const submission = classroomState.activeSubmissions[idx];
            if (!submission) return;

            activeFeedbackSubmissionId = submission.id;
            document.getElementById('teacher-feedback-student').textContent = `${submission.student_name || 'Ученик'} · ${submission.student_group || 'без группы'}`;
            document.getElementById('teacher-feedback-input').value = submission.teacher_feedback || '';
            document.getElementById('teacher-feedback-modal').classList.remove('hidden');
            document.getElementById('teacher-feedback-input').focus();
        }

        function closeTeacherFeedbackModal() {
            document.getElementById('teacher-feedback-modal')?.classList.add('hidden');
            activeFeedbackSubmissionId = null;
        }

        async function saveTeacherFeedback() {
            const submission = classroomState.activeSubmissions.find(item => String(item.id) === String(activeFeedbackSubmissionId));
            const input = document.getElementById('teacher-feedback-input');
            const saveBtn = document.getElementById('teacher-feedback-save-btn');
            const feedback = (input?.value || '').trim();

            if (!submission) return showToast('Работа не найдена. Обновите список и попробуйте снова.', 'warning');
            if (!sb || !currentUser) return showToast('Войдите в аккаунт преподавателя, чтобы сохранить комментарий.', 'warning');
            if (feedback.length > 2000) return showToast('Комментарий не должен превышать 2000 символов.', 'warning');

            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.textContent = 'Сохранение…';
            }

            try {
                const { data, error } = await sb
                    .from('submissions')
                    .update({
                        teacher_feedback: feedback || null,
                        teacher_feedback_at: feedback ? new Date().toISOString() : null
                    })
                    .eq('id', submission.id)
                    .select('id')
                    .maybeSingle();

                if (error) throw error;
                if (!data) throw new Error('Сохранение запрещено политикой доступа Supabase. Примените SQL-миграцию и проверьте права преподавателя на эту комнату.');

                submission.teacher_feedback = feedback || null;
                submission.teacher_feedback_at = feedback ? new Date().toISOString() : null;
                closeTeacherFeedbackModal();
                await loadRoomSubmissions(classroomState.activeRoomId, classroomState.activeRoomMeta?.title || 'Комната', classroomState.activeRoomMeta?.code || '');
                showToast(feedback ? 'Комментарий сохранён' : 'Комментарий удалён', 'success');
            } catch (err) {
                showToast(`Не удалось сохранить комментарий: ${err.message}`, 'warning');
            } finally {
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.textContent = 'Сохранить комментарий';
                }
            }
        }
        function openSubmissionInEditor(idx) {
            const sub = classroomState.activeSubmissions[idx];
            if (!sub) return;
            state.currentDocId = 'sub_' + sub.id;
            state.currentDocName = `${sub.student_name} (${sub.student_group || 'Класс'})`;
            document.getElementById('source-input').value = sub.code_content || '';
            document.getElementById('current-doc-name').textContent = state.currentDocName;
            closeCabinetModal();
            switchInputTab('editor');
            handleEditorInput();
            if ((sub.code_content || '').trim().length >= 12) {
                runAnalysis();
            }
            showToast(`Открыта работа студента: ${sub.student_name}`, 'info');
        }

        // --- ЭКСПОРТ РЕШЕНИЙ СТУДЕНТОВ В EXCEL (.XLSX) ---
        function formatExcelSafeFilename(str) {
            return String(str || 'VeriScan')
                .replace(/[\\/:*?"<>|\s]+/g, '_')
                .replace(/_+/g, '_')
                .replace(/^_|_$/g, '')
                .slice(0, 48) || 'VeriScan';
        }

        function formatSubmissionForExcel(s, idx, roomTitle, roomCode) {
            const failRecord = Array.isArray(s.defense_answers)
                ? s.defense_answers.find(a => a && (a.failed || a.question === '__EXAM_FAILED__'))
                : null;
            const isFailed = Boolean(s.telemetry?.examFailed || failRecord);
            const failReason = s.telemetry?.failReason || failRecord?.answer || (isFailed ? 'Выход со вкладки' : '');
            const pasteTries = Number(s.telemetry?.pasteBlockedCount || 0);
            const devtoolsTries = Number(s.telemetry?.devtoolsAttempts || 0);

            const antiCheatParts = [];
            if (isFailed && failReason) antiCheatParts.push(failReason);
            if (pasteTries > 0) antiCheatParts.push(`Попыток вставки: ${pasteTries}`);
            if (devtoolsTries > 0) antiCheatParts.push(`Попыток DevTools: ${devtoolsTries}`);
            if (s.telemetry?.codeTampered) antiCheatParts.push('Попытка подмены кода');
            if (s.telemetry?.lateSubmission) antiCheatParts.push('Отправка после таймера');

            const qaList = Array.isArray(s.defense_answers)
                ? s.defense_answers
                    .filter(a => a && a.question !== '__EXAM_FAILED__')
                    .map((a, i) => `${i + 1}) ${a.question || 'Вопрос'} — ${a.answer || '—'} [${a.passed ? 'Зачтено' : 'Не зачтено'}]`)
                    .join('\n')
                : '';

            const submittedDate = s.created_at
                ? new Date(s.created_at).toLocaleString('ru-RU')
                : (s.telemetry?.submittedAt ? new Date(s.telemetry.submittedAt).toLocaleString('ru-RU') : '—');

            const rawCode = String(s.code_content || '');
            const safeCode = rawCode.length > 32000 ? rawCode.slice(0, 32000) + '\n... [обрезано до лимита ячейки Excel]' : rawCode;

            return {
                '№': idx + 1,
                'Комната': roomTitle || '—',
                'Код комнаты': roomCode || '—',
                'ФИО студента': s.student_name || '—',
                'Группа / Класс': s.student_group || '—',
                'Вероятность ИИ (%)': Number(s.ai_probability) || 0,
                'Защита': isFailed ? '0/3' : `${s.defense_score ?? 0}/3`,
                'Статус': isFailed ? 'ПРОВАЛЕН' : 'Сдано',
                'Античит / Нарушения': antiCheatParts.join('; ') || 'Нарушений нет',
                'Ответы на защиту': qaList || (isFailed ? 'Экзамен прерван' : '—'),
                'Код / Текст решения': safeCode,
                'Дата и время сдачи': submittedDate
            };
        }

        function downloadExcelFallbackCsv(rows, baseFileName) {
            if (!rows.length) return;
            const headers = Object.keys(rows[0]);
            const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const csvLines = [
                headers.map(escapeCell).join(';'),
                ...rows.map(r => headers.map(h => escapeCell(r[h])).join(';'))
            ];
            const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${baseFileName}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        }

        function exportRoomSubmissionsExcel() {
            const subs = classroomState.activeSubmissions || [];
            const meta = classroomState.activeRoomMeta || { title: 'Комната', code: 'ROOM' };
            if (!subs.length) {
                return showToast('В этой комнате пока нет сданных работ для выгрузки', 'warning');
            }

            const rows = subs.map((s, idx) => formatSubmissionForExcel(s, idx, meta.title, meta.code));
            const dateStamp = new Date().toISOString().slice(0, 10);
            const baseFileName = `VeriScan_${formatExcelSafeFilename(meta.title)}_${formatExcelSafeFilename(meta.code)}_${dateStamp}`;

            if (!window.XLSX) {
                downloadExcelFallbackCsv(rows, baseFileName);
                showToast('Таблица скачана в формате CSV для Excel', 'success');
                return;
            }

            const failedCount = rows.filter(r => r['Статус'] === 'ПРОВАЛЕН').length;
            const avgAi = Math.round(rows.reduce((sum, r) => sum + (Number(r['Вероятность ИИ (%)']) || 0), 0) / rows.length);

            const summaryRows = [
                { 'Показатель': 'Название комнаты', 'Значение': meta.title },
                { 'Показатель': 'Код комнаты', 'Значение': meta.code },
                { 'Показатель': 'Всего сдано работ', 'Значение': rows.length },
                { 'Показатель': 'Успешно сдано', 'Значение': rows.length - failedCount },
                { 'Показатель': 'Провалено (Античит)', 'Значение': failedCount },
                { 'Показатель': 'Средняя вероятность ИИ (%)', 'Значение': avgAi },
                { 'Показатель': 'Дата выгрузки', 'Значение': new Date().toLocaleString('ru-RU') }
            ];

            const wb = window.XLSX.utils.book_new();
            const wsSolutions = window.XLSX.utils.json_to_sheet(rows);
            wsSolutions['!cols'] = [
                { wch: 5 }, { wch: 24 }, { wch: 13 }, { wch: 26 }, { wch: 15 },
                { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 30 }, { wch: 45 },
                { wch: 65 }, { wch: 20 }
            ];
            if (wsSolutions['!ref']) wsSolutions['!autofilter'] = { ref: wsSolutions['!ref'] };

            const wsSummary = window.XLSX.utils.json_to_sheet(summaryRows);
            wsSummary['!cols'] = [{ wch: 28 }, { wch: 36 }];

            window.XLSX.utils.book_append_sheet(wb, wsSolutions, 'Решения');
            window.XLSX.utils.book_append_sheet(wb, wsSummary, 'Сводка');
            window.XLSX.writeFile(wb, `${baseFileName}.xlsx`);
            showToast(`Скачан Excel-файл (${rows.length} раб.)`, 'success');
        }

        async function exportAllTeacherRoomsExcel() {
            if (!sb || !currentUser) return showToast('Войдите в аккаунт преподавателя', 'warning');
            const rooms = classroomState.teacherRooms || [];
            if (!rooms.length) {
                return showToast('У вас пока нет созданных комнат', 'warning');
            }

            const btn = document.getElementById('btn-export-all-excel');
            if (btn) btn.disabled = true;

            try {
                const roomIds = rooms.map(r => r.id);
                const roomMap = new Map(rooms.map(r => [r.id, r]));

                const { data, error } = await sb
                    .from('submissions')
                    .select('*')
                    .in('assignment_id', roomIds)
                    .order('created_at', { ascending: false });

                if (error) throw error;
                if (!data || !data.length) {
                    return showToast('По вашим комнатам еще нет сданных работ', 'warning');
                }

                const rows = data.map((s, idx) => {
                    const rm = roomMap.get(s.assignment_id) || {};
                    return formatSubmissionForExcel(s, idx, rm.title || 'Комната', rm.room_code || '—');
                });

                const dateStamp = new Date().toISOString().slice(0, 10);
                const baseFileName = `VeriScan_Все_решения_${dateStamp}`;

                if (!window.XLSX) {
                    downloadExcelFallbackCsv(rows, baseFileName);
                    showToast(`Скачан CSV для Excel (${rows.length} раб.)`, 'success');
                    return;
                }

                const roomsSummary = rooms.map((r, i) => {
                    const roomSubs = data.filter(s => s.assignment_id === r.id);
                    const failed = roomSubs.filter(s => {
                        const fr = Array.isArray(s.defense_answers) ? s.defense_answers.find(a => a && (a.failed || a.question === '__EXAM_FAILED__')) : null;
                        return Boolean(s.telemetry?.examFailed || fr);
                    }).length;
                    const avgAi = roomSubs.length
                        ? Math.round(roomSubs.reduce((acc, s) => acc + (Number(s.ai_probability) || 0), 0) / roomSubs.length)
                        : 0;
                    return {
                        '№': i + 1,
                        'Комната': r.title,
                        'Код': r.room_code,
                        'Таймер (мин)': r.time_limit_minutes || 3,
                        'Задание': (r.task_description || '').slice(0, 500) || '—',
                        'Сдано работ': roomSubs.length,
                        'Провалено (Античит)': failed,
                        'Средний % ИИ': avgAi
                    };
                });

                const wb = window.XLSX.utils.book_new();
                const wsAll = window.XLSX.utils.json_to_sheet(rows);
                wsAll['!cols'] = [
                    { wch: 5 }, { wch: 24 }, { wch: 13 }, { wch: 26 }, { wch: 15 },
                    { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 30 }, { wch: 45 },
                    { wch: 65 }, { wch: 20 }
                ];
                if (wsAll['!ref']) wsAll['!autofilter'] = { ref: wsAll['!ref'] };

                const wsRooms = window.XLSX.utils.json_to_sheet(roomsSummary);
                wsRooms['!cols'] = [
                    { wch: 5 }, { wch: 26 }, { wch: 12 }, { wch: 13 },
                    { wch: 45 }, { wch: 13 }, { wch: 20 }, { wch: 15 }
                ];
                if (wsRooms['!ref']) wsRooms['!autofilter'] = { ref: wsRooms['!ref'] };

                window.XLSX.utils.book_append_sheet(wb, wsAll, 'Все решения');
                window.XLSX.utils.book_append_sheet(wb, wsRooms, 'Комнаты');
                window.XLSX.writeFile(wb, `${baseFileName}.xlsx`);
                showToast(`Скачан общий Excel-отчет (${rows.length} раб. из ${rooms.length} комн.)`, 'success');
            } catch (err) {
                showToast(`Ошибка выгрузки Excel: ${err.message}`, 'warning');
            } finally {
                if (btn) btn.disabled = false;
            }
        }

        // --- РЕЖИМ СДАЧИ СТУДЕНТОМ (ЧИСТЫЙ UX-ПОТОК + СЕРВЕРНАЯ ПРОВЕРКА) ---
        function resetStudentSessionUI({ preserveRoomCodeInput = false } = {}) {
            stopStudentTimer();
            disarmExamAntiLeave();

            studentTelemetry = createEmptyTelemetry();
            classroomState.studentRoom = null;
            classroomState.examSessionId = null;
            classroomState.studentQuestions = [];
            classroomState.secondsLeft = 0;
            classroomState.examFinished = false;

            const codeEl = document.getElementById('stu-code-input');
            if (codeEl) {
                codeEl.value = '';
                codeEl.dataset.lastValidValue = '';
                lockManualInputOnly(codeEl);
            }

            const nameEl = document.getElementById('stu-name');
            const groupEl = document.getElementById('stu-group');
            if (nameEl) nameEl.value = '';
            if (groupEl) groupEl.value = '';

            if (!preserveRoomCodeInput) {
                const roomInput = document.getElementById('stu-room-code');
                if (roomInput) roomInput.value = '';
            }

            const qContainer = document.getElementById('stu-questions-container');
            if (qContainer) qContainer.innerHTML = '';

            closeTaskImageLightbox();

            const taskText = document.getElementById('stu-task-text');
            if (taskText) {
                taskText.textContent = '';
                taskText.classList.add('hidden');
            }

            const taskImg = document.getElementById('stu-task-image');
            if (taskImg) taskImg.src = '';
            document.getElementById('stu-task-image-wrap')?.classList.add('hidden');

            const summaryEl = document.getElementById('stu-result-summary');
            if (summaryEl) summaryEl.textContent = '';

            const startBtn = document.getElementById('stu-start-defense-btn');
            if (startBtn) {
                startBtn.disabled = false;
                startBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i><span>Перейти к защите (3 вопроса на время)</span>';
            }

            const submitFinalBtn = document.getElementById('stu-submit-final-btn');
            if (submitFinalBtn) {
                submitFinalBtn.disabled = false;
                submitFinalBtn.innerHTML = '<i data-lucide="check-circle" class="w-4 h-4"></i><span>Отправить работу преподавателю</span>';
            }

            document.getElementById('stu-step-1')?.classList.remove('hidden');
            document.getElementById('stu-step-2')?.classList.add('hidden');
            document.getElementById('stu-step-3')?.classList.add('hidden');
            document.getElementById('stu-work-area')?.classList.add('hidden');
            document.getElementById('stu-task-card')?.classList.add('hidden');
            document.getElementById('stu-room-info')?.classList.add('hidden');
            document.getElementById('stu-anticheat-banner')?.classList.add('hidden');
            document.getElementById('stu-timer-badge')?.classList.add('hidden');

            const titleEl = document.getElementById('stu-modal-title');
            const subtitleEl = document.getElementById('stu-modal-subtitle');
            if (titleEl) titleEl.textContent = 'Сдача работы по коду комнаты';
            if (subtitleEl) subtitleEl.textContent = 'Введите 6-значный код от преподавателя';
            lucide.createIcons();
        }

        function enterStudentFocusMode(prefillCode = '') {
            classroomState.inStudentMode = true;
            closeSettingsModal();
            closeShareModal();
            closeAuthModal();
            closeCabinetModal();

            document.getElementById('main-header')?.classList.add('hidden');
            document.getElementById('analyzer-main')?.classList.add('hidden');
            document.getElementById('main-footer')?.classList.add('hidden');
            document.getElementById('student-exam-view')?.classList.remove('hidden');

            resetStudentSessionUI({ preserveRoomCodeInput: false });

            const codeInput = document.getElementById('stu-room-code');
            if (codeInput) {
                codeInput.value = prefillCode ? prefillCode.toUpperCase() : '';
            }

            window.scrollTo({ top: 0, behavior: 'instant' });
            lucide.createIcons();

            if (prefillCode) {
                verifyStudentRoomCode();
            } else if (codeInput) {
                codeInput.focus();
            }
        }

        function exitStudentFocusMode() {
            if (classroomState.examLocked && !classroomState.examFinished) {
                const confirmed = confirm('Экзамен сейчас активен! Выход в режим анализатора прервет сдачу работы. Продолжить?');
                if (!confirmed) return;
            }

            classroomState.inStudentMode = false;
            resetStudentSessionUI({ preserveRoomCodeInput: false });

            document.getElementById('student-exam-view')?.classList.add('hidden');
            document.getElementById('main-header')?.classList.remove('hidden');
            document.getElementById('analyzer-main')?.classList.remove('hidden');
            document.getElementById('main-footer')?.classList.remove('hidden');

            // Очищаем ?room= из адресной строки без перезагрузки страницы
            try {
                const url = new URL(window.location.href);
                if (url.searchParams.has('room')) {
                    url.searchParams.delete('room');
                    history.replaceState(null, '', url.pathname + url.search + url.hash);
                }
            } catch (_) {}

            // Если страница открывалась сразу с ?room=КОД и редактор пуст — загружаем пресет
            const srcInput = document.getElementById('source-input');
            if (srcInput && !srcInput.value.trim()) {
                loadPreset('cpp_human', true);
            }
            lucide.createIcons();
        }

        function openStudentSubmitModal(prefillCode = '') {
            enterStudentFocusMode(prefillCode);
        }

        function closeStudentSubmitModal() {
            exitStudentFocusMode();
        }

        // Поиск комнаты СТРОГО через безопасную RPC-функцию get_room_by_code (RLS запрещает SELECT * FROM assignments)
        async function verifyStudentRoomCode() {
            if (!sb) return showToast('Supabase не подключен', 'warning');

            const codeInput = document.getElementById('stu-room-code');
            const checkBtn = document.getElementById('stu-check-room-btn');
            const code = (codeInput?.value || '').trim().toUpperCase();
            if (codeInput) codeInput.value = code;

            resetStudentSessionUI({ preserveRoomCodeInput: true });

            if (code.length < 4) {
                return showToast('Введите код комнаты', 'warning');
            }

            if (checkBtn) {
                checkBtn.disabled = true;
                checkBtn.textContent = 'Проверка...';
            }

            try {
                const { data: rpcRows, error } = await sb.rpc('get_room_by_code', { p_code: code });
                const data = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;

                if (error || !data || !data.id) {
                    return showToast('Комната с таким кодом не найдена или закрыта', 'warning');
                }

                classroomState.studentRoom = data;

                document.getElementById('stu-room-info').classList.remove('hidden');
                document.getElementById('stu-room-info-text').textContent = `Комната: ${data.title}`;
                document.getElementById('stu-room-time-text').textContent = `Таймер: ${data.time_limit_minutes || 3} мин`;
                document.getElementById('stu-modal-title').textContent = data.title;
                document.getElementById('stu-modal-subtitle').textContent = `Код комнаты: ${data.room_code}`;

                // Совместимость: поддерживаем как новые URL из Storage, так и старые Base64 data:image/
                const taskDesc = (data.task_description || '').trim();
                const rawImgUrl = (data.task_image_url || '').trim();
                const taskImgUrl = isSafeImageSrc(rawImgUrl) ? rawImgUrl : '';
                const taskCard = document.getElementById('stu-task-card');
                const taskText = document.getElementById('stu-task-text');
                const taskImgWrap = document.getElementById('stu-task-image-wrap');
                const taskImg = document.getElementById('stu-task-image');

                if (taskText) {
                    taskText.textContent = taskDesc;
                    taskText.classList.toggle('hidden', !taskDesc);
                }
                if (taskImg && taskImgWrap) {
                    taskImg.src = taskImgUrl || '';
                    taskImgWrap.classList.toggle('hidden', !taskImgUrl);
                }
                if (taskCard) {
                    taskCard.classList.toggle('hidden', !(taskDesc || taskImgUrl));
                }

                const codeEl = document.getElementById('stu-code-input');
                if (codeEl) {
                    codeEl.value = '';
                    codeEl.dataset.lastValidValue = '';
                    lockManualInputOnly(codeEl);
                }
                document.getElementById('stu-work-area')?.classList.remove('hidden');

                armExamAntiLeave();
                lucide.createIcons();
            } finally {
                if (checkBtn) {
                    checkBtn.disabled = false;
                    checkBtn.textContent = 'Проверить код';
                }
            }
        }

        // Генерация вопросов защиты СТРОГО на сервере (эталоны expectedAnswer и keywords никогда не приходят в браузер)
        async function startStudentDefense() {
            if (classroomState.examFinished) return;
            if (!classroomState.studentRoom) {
                return showToast('Сначала введите и проверьте код комнаты', 'warning');
            }
            const name = document.getElementById('stu-name').value.trim();
            const group = document.getElementById('stu-group').value.trim();
            const code = document.getElementById('stu-code-input').value.trim();

            if (!name) return showToast('Укажите ваше ФИО', 'warning');
            if (!group) return showToast('Укажите вашу группу или класс', 'warning');
            if (code.length < 15) return showToast('Напишите код или текст работы (минимум 15 символов)', 'warning');

            const startBtn = document.getElementById('stu-start-defense-btn');
            if (startBtn) {
                startBtn.disabled = true;
                startBtn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Подготовка вопросов на сервере...</span>';
                lucide.createIcons();
            }

            try {
                const resp = await fetch(getSmoothServiceUrl(), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_ANON_KEY
                    },
                    body: JSON.stringify({
                        action: 'start_defense',
                        room_code: classroomState.studentRoom.room_code,
                        student_name: name,
                        student_group: group,
                        code_content: code
                    })
                });

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data?.session_id || !Array.isArray(data.questions)) {
                    throw new Error(data?.error || `Ошибка сервера (HTTP ${resp.status})`);
                }

                classroomState.examSessionId = data.session_id;
                classroomState.studentQuestions = data.questions;

                document.getElementById('stu-questions-container').innerHTML = data.questions.map((q, idx) => `
                    <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border space-y-2">
                        <div class="text-[11px] font-mono font-bold text-indigo-700 dark:text-indigo-300">Вопрос #${idx + 1}: ${escapeHtml(q.target)}</div>
                        <div class="p-2 rounded-lg bg-slate-900 dark:bg-obsidian-bg text-emerald-300 font-mono text-[11px] overflow-x-auto">${escapeHtml(q.snippet)}</div>
                        <p class="text-xs font-semibold text-slate-900 dark:text-zinc-100">${escapeHtml(q.question)}</p>
                        <input id="stu-ans-${idx}" type="text" autocomplete="off" placeholder="Ваш ответ своими словами (только вручную)..." class="w-full px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-obsidian-border bg-white dark:bg-obsidian-bg text-xs text-slate-900 dark:text-zinc-100 outline-none focus:border-indigo-500">
                    </div>
                `).join('');

                data.questions.forEach((_, idx) => {
                    lockManualInputOnly(document.getElementById(`stu-ans-${idx}`));
                });

                document.getElementById('stu-step-1').classList.add('hidden');
                document.getElementById('stu-step-2').classList.remove('hidden');

                const limitMins = Number(data.time_limit_minutes) || classroomState.studentRoom.time_limit_minutes || 3;
                classroomState.secondsLeft = limitMins * 60;
                const timerBadge = document.getElementById('stu-timer-badge');
                timerBadge.classList.remove('hidden');
                updateStudentTimerBadge();

                classroomState.timerInterval = setInterval(() => {
                    classroomState.secondsLeft -= 1;
                    updateStudentTimerBadge();
                    if (classroomState.secondsLeft <= 0) {
                        stopStudentTimer();
                        submitStudentWork(true);
                    }
                }, 1000);
            } catch (err) {
                showToast(`Не удалось начать защиту: ${err.message}`, 'warning');
                if (startBtn) {
                    startBtn.disabled = false;
                    startBtn.innerHTML = '<i data-lucide="play" class="w-4 h-4"></i><span>Перейти к защите (3 вопроса на время)</span>';
                    lucide.createIcons();
                }
            }
        }

        function updateStudentTimerBadge() {
            const m = Math.floor(Math.max(0, classroomState.secondsLeft) / 60);
            const s = Math.max(0, classroomState.secondsLeft) % 60;
            document.getElementById('stu-timer-badge').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }

        function stopStudentTimer() {
            if (classroomState.timerInterval) {
                clearInterval(classroomState.timerInterval);
                classroomState.timerInterval = null;
            }
        }

        // Отправка работы СТРОГО через Edge Function submit_exam (клиент не считает баллы и не делает INSERT в submissions)
        async function submitStudentWork(isAuto = false, failInfo = null) {
            if (!classroomState.studentRoom) return;
            if (!failInfo && classroomState.examFinished) return;

            classroomState.examFinished = true;
            stopStudentTimer();
            disarmExamAntiLeave();

            const isFailed = Boolean(failInfo?.failed);
            const failReason = failInfo?.failReason || '';

            const btn = document.getElementById('stu-submit-final-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Серверная проверка и сохранение...</span>';
                lucide.createIcons();
            }

            const rawName = document.getElementById('stu-name').value.trim();
            const rawGroup = document.getElementById('stu-group').value.trim();
            const rawCode = document.getElementById('stu-code-input').value.trim();

            // Отправляем на сервер ТОЛЬКО сырые тексты ответов студента (без эталонов и оценок!)
            const defenseAnswersTextOnly = isFailed
                ? []
                : classroomState.studentQuestions.map((_, idx) => (document.getElementById(`stu-ans-${idx}`)?.value || '').trim());

            const payload = {
                action: 'submit_exam',
                session_id: classroomState.examSessionId || null,
                room_code: classroomState.studentRoom.room_code,
                student_name: rawName || (isFailed ? 'Без ФИО (покинул вкладку)' : 'Студент'),
                student_group: rawGroup || '—',
                code_content: rawCode,
                defense_answers: defenseAnswersTextOnly,
                telemetry: {
                    tabSwitches: studentTelemetry.tabSwitches,
                    pasteBlockedCount: studentTelemetry.pasteBlockedCount,
                    devtoolsAttempts: studentTelemetry.devtoolsAttempts
                },
                is_auto: Boolean(isAuto),
                is_failed: isFailed,
                fail_reason: failReason
            };

            // Переключаем UI на экран результата
            document.getElementById('stu-step-1').classList.add('hidden');
            document.getElementById('stu-step-2').classList.add('hidden');
            document.getElementById('stu-timer-badge').classList.add('hidden');
            document.getElementById('stu-step-3').classList.remove('hidden');

            const iconBox = document.getElementById('stu-result-icon');
            const titleEl = document.getElementById('stu-result-title');
            const summaryEl = document.getElementById('stu-result-summary');

            if (isFailed) {
                iconBox.className = 'w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto';
                iconBox.innerHTML = '<i data-lucide="alert-octagon" class="w-6 h-6"></i>';
                titleEl.className = 'text-base font-bold text-rose-600 dark:text-rose-400';
                titleEl.textContent = 'Экзамен автоматически провален!';
                summaryEl.textContent = `Причина: ${failReason}. Отметка «ПРОВАЛЕН» отправлена на сервер преподавателю.`;
                showToast(`Экзамен провален: ${failReason}`, 'warning');
            } else {
                iconBox.className = 'w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto';
                iconBox.innerHTML = '<i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i>';
                titleEl.className = 'text-base font-bold text-slate-900 dark:text-zinc-50';
                titleEl.textContent = 'Проверка ответов на сервере...';
                summaryEl.textContent = 'Подождите секунду, работа фиксируется в базе преподавателя.';
            }
            lucide.createIcons();

            try {
                const resp = await fetch(getSmoothServiceUrl(), {
                    method: 'POST',
                    keepalive: isFailed,
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_ANON_KEY
                    },
                    body: JSON.stringify(payload)
                });

                const resData = await resp.json().catch(() => ({}));
                if (!resp.ok || !resData?.success) {
                    throw new Error(resData?.error || `Ошибка сервера (HTTP ${resp.status})`);
                }

                if (!isFailed) {
                    const retryBtn = document.getElementById('stu-retry-submit-btn');
                    if (retryBtn) retryBtn.classList.add('hidden');
                    iconBox.className = 'w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto';
                    iconBox.innerHTML = '<i data-lucide="check-check" class="w-6 h-6"></i>';
                    titleEl.className = 'text-base font-bold text-slate-900 dark:text-zinc-50';
                    titleEl.textContent = 'Работа успешно отправлена!';
                    summaryEl.textContent = `${isAuto ? 'Время вышло — работа отправлена автоматически. ' : ''}Серверная оценка защиты: ${resData.defense_score} из ${resData.total_questions}. Преподаватель уже видит вашу работу.`;
                    lucide.createIcons();
                }
            } catch (err) {
                if (!isFailed) {
                    classroomState.examFinished = false;
                    iconBox.className = 'w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto';
                    iconBox.innerHTML = '<i data-lucide="alert-triangle" class="w-6 h-6"></i>';
                    titleEl.textContent = 'Ошибка отправки работы';
                    summaryEl.textContent = `${err.message} Проверьте соединение и повторите отправку.`;
                    const retryBtn = document.getElementById('stu-retry-submit-btn');
                    if (retryBtn) retryBtn.classList.remove('hidden');
                    lucide.createIcons();
                }
                showToast(`Ошибка отправки на сервер: ${err.message}`, 'warning');
            } finally {
                if (btn) btn.disabled = false;
            }
        }

        window.addEventListener('DOMContentLoaded', () => {
            lockManualInputOnly(document.getElementById('stu-code-input'));
        });

