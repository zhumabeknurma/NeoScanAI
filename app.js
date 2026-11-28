/* Общая основа: интерфейс, загрузка файлов, OCR и локальная проверка. */

// SYSTEM_PROMPT и весовые коэффициенты перенесены строго на сервер (Supabase Edge Function smooth-service).

        const PRESETS = {
            cpp_human: {
                id: 'preset_cpp_human',
                name: 'binsearch_contest.cpp',
                ext: 'cpp',
                content: `#include <bits/stdc++.h>
using namespace std;

// fix: переполнение при сумме l + r
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n,k;
    if(!(cin>>n>>k)) return 0;

    vector<long long> a(n);
    long long mx=0, sum=0;
    for(int i=0;i<n;i++){
        cin>>a[i];
        mx=max(mx,a[i]);
        sum+=a[i];
    }

    long long l=mx, r=sum, ans=sum;
    while(l<=r){
        long long mid=l+(r-l)/2;
        int cnt=1;
        long long cur=0;
        for(int i=0;i<n;i++){
            if(cur+a[i]>mid){
                cnt++;
                cur=a[i];
            }else{
                cur+=a[i];
            }
        }
        if(cnt<=k){
            ans=mid;
            r=mid-1;
        }else{
            l=mid+1;
        }
    }

    // test output
    cout<<ans<<"\n";
    return 0;
}`
            },
            py_ai: {
                id: 'preset_py_ai',
                name: 'max_subarray_solver.py',
                ext: 'py',
                content: `from typing import List, Tuple


def find_maximum_subarray_sum(numbers: List[int]) -> Tuple[int, int, int]:
    """
    Вычисляет максимальную сумму непрерывного подмассива с использованием алгоритма Кадане.
    Возвращает кортеж: (максимальная_сумма, начальный_индекс, конечный_индекс).
    """
    if not numbers:
        return 0, -1, -1

    # Инициализируем переменные для отслеживания текущей и максимальной суммы
    current_max_sum: int = numbers[0]
    global_max_sum: int = numbers[0]
    start_index: int = 0
    end_index: int = 0
    temp_start_index: int = 0

    # Проходим по всем элементам массива, начиная со второго элемента
    for current_index in range(1, len(numbers)):
        current_value = numbers[current_index]

        # Проверяем, выгоднее ли начать новый подмассив с текущего элемента
        if current_value > current_max_sum + current_value:
            current_max_sum = current_value
            temp_start_index = current_index
        else:
            current_max_sum += current_value

        # Обновляем глобальный максимум при необходимости
        if current_max_sum > global_max_sum:
            global_max_sum = current_max_sum
            start_index = temp_start_index
            end_index = current_index

    # Возвращаем итоговый результат вычислений
    return global_max_sum, start_index, end_index`
            },
            ai_text: {
                id: 'preset_ai_text',
                name: 'Эссе_ИИ_алгоритмы.txt',
                ext: 'txt',
                content: `В современном мире алгоритмическое мышление играет ключевую роль в подготовке специалистов цифровой экономики. Важно отметить, что для того чтобы обеспечить устойчивое развитие навыков программирования, необходимо внедрять практику решения олимпиадных задач на основе системного анализа данных.

Во-первых, изучение базовых структур данных при помощи интерактивных платформ позволяет существенно снизить порог входа для начинающих разработчиков. Во-вторых, в зависимости от уровня подготовки учащегося, адаптивные тренажеры способствуют формированию глубокого понимания вычислительной сложности. Кроме того, использование автоматизированных систем тестирования в качестве инструмента проверки открывает доступ к мгновенной обратной связи — независимо от времени суток.

Таким образом, подводя итог, можно с уверенностью сказать, что регулярная алгоритмическая практика представляет собой ключевой аспект профессионального роста. В заключение стоит подчеркнуть, что в случае если студенты систематически анализируют граничные случаи, они смогут эффективно решать сложные инженерные задачи.`
            },
            mixed: {
                id: 'preset_mixed',
                name: 'graph_bfs_hybrid.py',
                ext: 'py',
                content: `from collections import deque
from typing import Dict, List


def build_shortest_paths(adjacency_list: Dict[int, List[int]], start_node: int) -> Dict[int, int]:
    """
    Вычисляет кратчайшие расстояния от стартовой вершины в невзвешенном графе.
    Для того чтобы избежать повторного посещения вершин, используется словарь расстояний.
    """
    # Инициализируем очередь и словарь посещенных вершин
    visited_distances: Dict[int, int] = {start_node: 0}
    bfs_queue = deque([start_node])

    while bfs_queue:
        current_vertex = bfs_queue.popleft()
        for neighbor_vertex in adjacency_list.get(current_vertex, []):
            if neighbor_vertex not in visited_distances:
                visited_distances[neighbor_vertex] = visited_distances[current_vertex] + 1
                bfs_queue.append(neighbor_vertex)

    return visited_distances


# тут дописал ввод с клавиатуры вручную для задачи
n,m=map(int,input().split())
adj={i:[] for i in range(1,n+1)}
for _ in range(m):
    u,v=map(int,input().split())
    adj[u].append(v)
    adj[v].append(u)

# fix: проверить если вершины 1 нет
ans=build_shortest_paths(adj,1)
print(len(ans))`
            }
        };

        const PROVIDER_PRESETS = {
            openai: { endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
            openrouter: { endpoint: 'https://openrouter.ai/api/v1/chat/completions', model: 'openai/gpt-4o-mini' },
            gemini: { endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash' },
            groq: { endpoint: 'https://api.groq.com/openai/v1/chat/completions', model: 'meta-llama/llama-4-scout-17b-16e-instruct' },
            custom: { endpoint: '', model: '' }
        };

        const state = {
            currentDocId: 'preset_cpp_human',
            currentDocName: 'binsearch_contest.cpp',
            library: [],
            lastReport: null,
            lastAnalyzedText: '',
            defenseRotation: 0,
            segmentFilter: 'all',
            shareUrlMode: 'analysis',
            config: {
                mode: localStorage.getItem('veriscan_mode') || 'local',
                provider: localStorage.getItem('veriscan_provider') || 'openai',
                endpoint: localStorage.getItem('veriscan_endpoint') || PROVIDER_PRESETS.openai.endpoint,
                model: localStorage.getItem('veriscan_model') || PROVIDER_PRESETS.openai.model,
                apiKey: localStorage.getItem('veriscan_apikey') || '',
                maskPii: localStorage.getItem('veriscan_mask_pii') !== 'false'
            }
        };

        window.addEventListener('DOMContentLoaded', () => {
            lucide.createIcons();
            // Удаляем устаревший общий локальный кэш медиатеки: теперь файлы строго привязаны к аккаунту
            try { localStorage.removeItem('veriscan_library_v5'); } catch (e) {}
            state.library = [];
            renderLibrary();
            setupDragAndDrop();
            setupClipboardPasteOCR();
            updateHeaderEngineBadge();

            const initRoomCode = new URLSearchParams(window.location.search).get('room');
            if (initRoomCode) {
                openStudentSubmitModal(initRoomCode);
                return;
            }
            if (tryRestoreFromShareHash()) {
                return;
            }
            loadPreset('cpp_human', true);
        });

        function toggleTheme() {
            const isDark = document.documentElement.classList.toggle('dark');
            try { localStorage.setItem('veriscan_theme', isDark ? 'dark' : 'light'); } catch (e) {}
            lucide.createIcons();
        }

        function loadLibraryFromStorage() {
            // Локальное хранение отключено: медиатека хранится только в облаке конкретного аккаунта
            state.library = [];
            renderLibrary();
        }

        function persistLibrary() {
            // Переопределяется в облачной секции Supabase для сохранения только в текущий аккаунт
        }

        async function clearAccountLibrary() {
            if (!sb || !currentUser) {
                showToast('Войдите в аккаунт для управления своей Медиатекой', 'warning');
                return;
            }
            if (!state.library.length) return;
            if (!confirm('Очистить все сохраненные файлы из Медиатеки вашего аккаунта?')) return;

            const { error } = await sb
                .from('user_documents')
                .delete()
                .eq('user_id', currentUser.id);

            if (error) {
                showToast(`Ошибка очистки Медиатеки: ${error.message}`, 'warning');
                return;
            }
            state.library = [];
            state.currentDocId = null;
            renderLibrary();
            showToast('Личная Медиатека аккаунта очищена', 'info');
        }

        function resetLibraryDefaults() {
            clearAccountLibrary();
        }

        function renderLibrary() {
            const list = document.getElementById('library-items-list');
            const badge = document.getElementById('library-count-badge');
            const subtitle = document.getElementById('library-subtitle');
            const clearBtn = document.getElementById('library-clear-btn');

            const isAuthed = Boolean(typeof currentUser !== 'undefined' && currentUser);
            if (badge) badge.textContent = isAuthed ? state.library.length : 0;
            if (subtitle) subtitle.textContent = isAuthed ? 'Личные файлы аккаунта — в 1 клик' : 'Личная медиатека доступна после входа';
            if (clearBtn) clearBtn.classList.toggle('hidden', !isAuthed || state.library.length === 0);

            if (!isAuthed) {
                list.innerHTML = `
                    <div class="py-10 px-4 text-center space-y-3">
                        <div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                            <i data-lucide="lock" class="w-5 h-5"></i>
                        </div>
                        <div class="space-y-1">
                            <p class="text-xs font-semibold text-slate-700 dark:text-zinc-200">Медиатека привязана к аккаунту</p>
                            <p class="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">Файлы не сохраняются локально в браузере. Войдите, чтобы видеть и сохранять только свои документы.</p>
                        </div>
                        <button type="button" onclick="openAccountEntry()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs transition">Войти в аккаунт</button>
                    </div>
                `;
                lucide.createIcons();
                return;
            }

            if (!state.library.length) {
                list.innerHTML = `<div class="py-10 px-3 text-center text-xs text-slate-400 dark:text-zinc-500">В вашем аккаунте пока нет сохраненных файлов. Загрузите файл, фото или нажмите «В медиатеку».</div>`;
                return;
            }

            const iconMap = {
                py: 'file-code', js: 'file-code', ts: 'file-code', cpp: 'terminal', c: 'terminal',
                pas: 'cpu', java: 'file-code', html: 'code', css: 'palette', docx: 'file-text',
                pdf: 'file-spreadsheet', ocr: 'camera', txt: 'align-left'
            };

            list.innerHTML = state.library.map(item => {
                const isActive = item.id === state.currentDocId;
                const icon = iconMap[item.ext] || 'file';
                let scoreBadge = '';
                if (typeof item.lastScore === 'number') {
                    const cls = item.lastScore >= 65
                        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
                        : item.lastScore >= 36
                            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
                    scoreBadge = `<span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${cls} shrink-0">${item.lastScore}%</span>`;
                }

                return `
                    <div onclick="selectLibraryItem('${item.id}')" class="group cursor-pointer p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${isActive ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-300 dark:border-indigo-500/40' : 'bg-white dark:bg-obsidian-card border-[#E2E8F0] dark:border-obsidian-border hover:bg-slate-50 dark:hover:bg-obsidian-panel'}">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-obsidian-panel text-slate-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
                                <i data-lucide="${icon}" class="w-4 h-4"></i>
                            </div>
                            <div class="min-w-0">
                                <p class="text-xs font-semibold text-slate-800 dark:text-zinc-100 truncate">${escapeHtml(item.name)}</p>
                                <div class="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-zinc-500">
                                    <span class="uppercase font-mono">${escapeHtml(item.ext)}</span>
                                    <span>•</span><span>${escapeHtml(item.size)}</span>
                                    <span>•</span><span>${escapeHtml(item.time)}</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            ${scoreBadge}
                            <button onclick="deleteLibraryItem(event, '${item.id}')" class="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition" title="Удалить из медиатеки">
                                <i data-lucide="x" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            lucide.createIcons();
        }

        function selectLibraryItem(id) {
            const item = state.library.find(x => x.id === id);
            if (!item) return;
            state.currentDocId = item.id;
            state.currentDocName = item.name;
            document.getElementById('source-input').value = item.content;
            document.getElementById('current-doc-name').textContent = item.name;
            switchInputTab('editor');
            handleEditorInput();
            renderLibrary();
            runAnalysis();
        }

        function deleteLibraryItem(e, id) {
            e.stopPropagation();
            state.library = state.library.filter(x => x.id !== id);
            persistLibrary();
            renderLibrary();
        }

        function saveCurrentToLibrary() {
            if (!sb || !currentUser) {
                showToast('Войдите в аккаунт, чтобы сохранять файлы в личную Медиатеку', 'warning');
                openAccountEntry();
                return;
            }
            const text = document.getElementById('source-input').value.trim();
            if (!text) return showToast('Поле редактора пустое — нечего сохранять.', 'warning');
            const info = detectContentType(text);
            const ext = info.isCode ? info.ext : 'txt';
            const now = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
            const newItem = {
                id: 'doc_' + Date.now(),
                name: state.currentDocName || `Документ_${state.library.length + 1}.${ext}`,
                ext, size: formatBytes(new Blob([text]).size), time: now, lastScore: null, content: text
            };
            state.library.unshift(newItem);
            state.library = state.library.slice(0, 25);
            state.currentDocId = newItem.id;
            persistLibrary();
            renderLibrary();
            showToast(`Сохранено в Медиатеку аккаунта: «${newItem.name}»`, 'success');
        }

        function loadPreset(key, autoRun = true) {
            const p = PRESETS[key];
            if (!p) return;
            state.currentDocId = p.id;
            state.currentDocName = p.name;
            document.getElementById('source-input').value = p.content;
            document.getElementById('current-doc-name').textContent = p.name;
            switchInputTab('editor');
            handleEditorInput();
            renderLibrary();
            if (autoRun) runAnalysis();
        }

        function clearEditor() {
            document.getElementById('source-input').value = '';
            state.currentDocId = null;
            state.currentDocName = 'Новый_документ.txt';
            document.getElementById('current-doc-name').textContent = state.currentDocName;
            handleEditorInput();
            renderLibrary();
        }

        function switchInputTab(tab) {
            ['editor', 'upload', 'ocr'].forEach(t => {
                const panel = document.getElementById(`tab-panel-${t}`);
                const btn = document.getElementById(`tab-btn-${t}`);
                if (t === tab) {
                    panel.classList.remove('hidden');
                    btn.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-obsidian-card text-slate-900 dark:text-zinc-50 shadow-2xs transition';
                } else {
                    panel.classList.add('hidden');
                    btn.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 transition';
                }
            });
        }

        function handleEditorInput() {
            const text = document.getElementById('source-input').value;
            document.getElementById('stat-chars').textContent = text.length.toLocaleString('ru-RU');
            document.getElementById('stat-words').textContent = (text.trim() ? text.trim().split(/\s+/).length : 0).toLocaleString('ru-RU');
            document.getElementById('stat-lines').textContent = (text ? text.split(/\r\n|\r|\n/).length : 0).toLocaleString('ru-RU');
            const info = detectContentType(text);
            document.getElementById('live-type-badge').textContent = info.isCode ? `Код: ${info.lang}` : 'Текст';
        }

        function setupDragAndDrop() {
            const zone = document.getElementById('drop-zone');
            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
                zone.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); });
            });
            zone.addEventListener('dragover', () => zone.classList.add('border-indigo-500'));
            zone.addEventListener('dragleave', () => zone.classList.remove('border-indigo-500'));
            zone.addEventListener('drop', e => {
                zone.classList.remove('border-indigo-500');
                if (e.dataTransfer.files?.length) processFiles(e.dataTransfer.files);
            });
        }

        function handleFilesSelected(e) {
            if (e.target.files?.length) processFiles(e.target.files);
            e.target.value = '';
        }

        async function processFiles(fileList) {
            for (const file of Array.from(fileList)) {
                const ext = (file.name.split('.').pop() || 'txt').toLowerCase();
                if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
                    switchInputTab('ocr');
                    await processImageOCR(file, file.name);
                    return;
                }
                let text = '';
                try {
                    if (ext === 'docx' && window.mammoth) {
                        const buf = await file.arrayBuffer();
                        const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
                        text = res.value || '';
                    } else if (ext === 'pdf' && window.pdfjsLib) {
                        text = await extractPdfText(file);
                    } else {
                        text = await file.text();
                    }
                } catch (err) {
                    showToast(`Ошибка чтения ${file.name}: ${err.message}`, 'warning');
                    continue;
                }
                const now = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                const newItem = {
                    id: 'file_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
                    name: file.name, ext, size: formatBytes(file.size), time: now, lastScore: null, content: text
                };
                if (sb && currentUser) {
                    state.library.unshift(newItem);
                    state.library = state.library.slice(0, 25);
                    state.currentDocId = newItem.id;
                } else {
                    state.currentDocId = null;
                }
                state.currentDocName = newItem.name;
                document.getElementById('source-input').value = text;
                document.getElementById('current-doc-name').textContent = newItem.name;
            }
            if (sb && currentUser) persistLibrary();
            renderLibrary();
            switchInputTab('editor');
            handleEditorInput();
            runAnalysis();
            showToast(`Файл «${state.currentDocName}» загружен и проанализирован`, 'success');
        }

        async function extractPdfText(file) {
            const buf = await file.arrayBuffer();
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
            let out = '';
            for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                out += content.items.map(it => it.str).join(' ') + '\n\n';
            }
            return out.trim();
        }

        function setupClipboardPasteOCR() {
            window.addEventListener('paste', e => {
                const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
                if (!items) return;

                // Не перехватываем вставку фото в OCR во время экзамена студента
                const studentModalOpen = !document.getElementById('student-exam-view')?.classList.contains('hidden');
                if (studentModalOpen) return;

                // Если открыт кабинет преподавателя — прикрепляем вставленный скриншот к заданию комнаты
                const cabinetOpen = !document.getElementById('cabinet-modal')?.classList.contains('hidden');
                const teacherVisible = !document.getElementById('cab-teacher-section')?.classList.contains('hidden');

                for (const item of items) {
                    if (item.type && item.type.startsWith('image/')) {
                        const file = item.getAsFile();
                        if (file) {
                            if (cabinetOpen && teacherVisible) {
                                e.preventDefault();
                                attachRoomTaskPhotoFile(file);
                                return;
                            }
                            switchInputTab('ocr');
                            processImageOCR(file, `Скриншот_${new Date().toLocaleTimeString('ru-RU').replace(/:/g, '-')}.png`);
                        }
                    }
                }
            });
        }

        function handlePhotoSelected(e) {
            const file = e.target.files?.[0];
            if (file) processImageOCR(file, file.name);
            e.target.value = '';
        }

        const OCR_VISION_PROMPT = [
            'Ты — точный транскрибатор изображений (рукописные тетради, конспекты, скриншоты и фото кода).',
            'Извлеки весь текст или программный код с изображения максимально дословно.',
            'КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА:',
            '1. КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО исправлять орфографические, грамматические и пунктуационные ошибки, опечатки, ошибки -тся/-ться, слитное/раздельное написание, пропущенные запятые, отсутствие пробелов после точек/запятых и строчные буквы в начале предложений или абзацев. Переписывай ошибки автора БУКВА В БУКВУ.',
            '2. Для программного кода сохраняй исходные отступы, имена переменных и отсутствие пробелов вокруг операторов («слитки» вроде for(int i=0;i<n;i++), cin>>n;) без автоформатирования.',
            '3. Верни ТОЛЬКО распознанный текст или код без вводных фраз, пояснений и markdown-оберток (```).'
        ].join('\n');

        function formatOcrError(err) {
            if (typeof err === 'string' && err.trim()) return err.trim();
            if (err && typeof err.message === 'string' && err.message.trim()) return err.message.trim();
            return 'Сбой распознавания изображения';
        }

        function compressImageToDataUrl(file, maxSide = 1280, quality = 0.82) {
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

                        // Белый фон для прозрачных PNG-скриншотов перед экспортом в JPEG
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, width, height);
                        ctx.drawImage(img, 0, 0, width, height);

                        const dataUrl = canvas.toDataURL('image/jpeg', quality);
                        URL.revokeObjectURL(objectUrl);
                        resolve(dataUrl);
                    } catch (e) {
                        URL.revokeObjectURL(objectUrl);
                        reject(e);
                    }
                };

                img.onerror = () => {
                    URL.revokeObjectURL(objectUrl);
                    // Фолбэк на FileReader, если браузер не декодировал формат через Image
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result || ''));
                    reader.onerror = () => reject(new Error('Не удалось прочитать файл изображения'));
                    reader.readAsDataURL(file);
                };

                img.src = objectUrl;
            });
        }

        async function processImageOCR(file, name) {
            const card = document.getElementById('ocr-progress-card');
            const thumb = document.getElementById('ocr-thumb');
            const statusLbl = document.getElementById('ocr-status-label');
            const pctLbl = document.getElementById('ocr-percent-label');
            const bar = document.getElementById('ocr-bar');

            card.classList.remove('hidden');
            if (thumb.dataset.prevObjectUrl) {
                URL.revokeObjectURL(thumb.dataset.prevObjectUrl);
            }
            const previewUrl = URL.createObjectURL(file);
            thumb.src = previewUrl;
            thumb.dataset.prevObjectUrl = previewUrl;

            statusLbl.textContent = 'Сжатие и подготовка изображения...';
            pctLbl.textContent = '10%';
            bar.style.width = '10%';

            try {
                // Подтягиваем сессию и профиль, если они еще не загружены
                if (sb && !currentUser) {
                    try {
                        const { data: { session } } = await sb.auth.getSession();
                        currentUser = session?.user || null;
                    } catch (_) {}
                }
                if (sb && currentUser && (!currentProfile || typeof currentProfile.credits !== 'number')) {
                    await loadUserProfile();
                }

                let extracted = '';
                let usedVisionEngine = '';

                // 1. Режим «Свой API-ключ» (0 кредитов платформы)
                if (state.config.mode === 'custom' && state.config.apiKey && state.config.endpoint) {
                    try {
                        statusLbl.textContent = `Распознавание через Vision API (${state.config.model || 'custom'})...`;
                        pctLbl.textContent = '45%';
                        bar.style.width = '45%';
                        extracted = await extractTextWithVisionAPI(file);
                        if (extracted) usedVisionEngine = 'Vision API';
                    } catch (vErr) {
                        console.warn('Custom Vision API недоступен:', vErr);
                        showToast(`Свой Vision API недоступен (${formatOcrError(vErr)}). Пробуем резерв.`, 'warning');
                    }
                }

                // 2. Режим Cloud Auto ИЛИ авторизованный пользователь с балансом >= 2 кредитов
                const userCredits = typeof currentProfile?.credits === 'number' ? currentProfile.credits : 0;
                const shouldUseCloudVision = !extracted && (
                    state.config.mode === 'cloud_free' || (sb && currentUser && userCredits >= 2)
                );

                if (shouldUseCloudVision) {
                    if (!sb || !currentUser) {
                        showToast('Облачное распознавание рукописи (Vision OCR) стоит 2 кредита. Войдите в аккаунт (+10 кред.) — пока пробуем локальный Tesseract.js.', 'warning');
                    } else if (userCredits < 2) {
                        showToast('Недостаточно кредитов для Cloud Vision OCR (нужно 2 кред.). Используем локальный Tesseract.js.', 'warning');
                    } else {
                        try {
                            statusLbl.textContent = 'Распознавание рукописи и текста (Cloud Vision • -2 кред.)...';
                            pctLbl.textContent = '45%';
                            bar.style.width = '45%';
                            extracted = await extractTextWithCloudVision(file);
                            if (extracted) usedVisionEngine = 'Cloud Vision (-2 кред.)';
                        } catch (cErr) {
                            console.warn('Cloud Vision OCR error:', cErr);
                            showToast(`Cloud Vision недоступен (${formatOcrError(cErr)}). Пробуем локальный Tesseract.js.`, 'warning');
                        }
                    }
                }

                // 3. Фолбэк на локальный Tesseract.js (для печатного текста и скриншотов)
                if (!extracted) {
                    if (!window.Tesseract) {
                        throw new Error('Библиотека локального OCR (Tesseract.js) не загружена.');
                    }
                    statusLbl.textContent = 'Локальный OCR (загрузка Tesseract rus+eng)...';
                    pctLbl.textContent = '20%';
                    bar.style.width = '20%';

                    // Сжатый JPEG защищает Safari/WebKit от переполнения памяти WASM на фото с телефона
                    const tesseractInput = await compressImageToDataUrl(file, 1600, 0.9).catch(() => file);
                    const res = await window.Tesseract.recognize(tesseractInput, 'rus+eng', {
                        workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
                        corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5',
                        logger: m => {
                            if (m.status === 'recognizing text') {
                                const pct = Math.max(20, Math.round((m.progress || 0) * 100));
                                statusLbl.textContent = 'Локальный OCR (Tesseract rus+eng)...';
                                pctLbl.textContent = `${pct}%`;
                                bar.style.width = `${pct}%`;
                            }
                        }
                    });
                    extracted = (res?.data?.text || '').trim();
                    if (extracted) usedVisionEngine = 'Tesseract.js';
                }

                if (!extracted || extracted.length < 5) {
                    throw new Error('Не удалось распознать читаемый текст на изображении.');
                }

                pctLbl.textContent = '100%';
                bar.style.width = '100%';
                statusLbl.textContent = `Готово (${usedVisionEngine})! Перенос в редактор...`;

                const now = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                const newItem = {
                    id: 'ocr_' + Date.now(),
                    name: `[OCR] ${name}`,
                    ext: 'ocr',
                    size: formatBytes(file.size),
                    time: now,
                    lastScore: null,
                    content: extracted
                };
                if (sb && currentUser) {
                    state.library.unshift(newItem);
                    state.library = state.library.slice(0, 25);
                    state.currentDocId = newItem.id;
                } else {
                    state.currentDocId = null;
                }
                state.currentDocName = newItem.name;
                document.getElementById('source-input').value = extracted;
                document.getElementById('current-doc-name').textContent = newItem.name;
                if (sb && currentUser) persistLibrary();
                renderLibrary();

                setTimeout(() => {
                    switchInputTab('editor');
                    handleEditorInput();
                    runAnalysis();
                }, 350);
                showToast(`Распознано через ${usedVisionEngine}! Запускаем экспертизу.`, 'success');
            } catch (err) {
                const errMsg = formatOcrError(err);
                statusLbl.textContent = 'Ошибка OCR: ' + errMsg;
                pctLbl.textContent = '0%';
                bar.style.width = '0%';
                showToast('Ошибка OCR: ' + errMsg, 'warning');
            }
        }

        async function extractTextWithCloudVision(file) {
            if (!sb) throw new Error('Supabase не подключен');
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.access_token) throw new Error('Войдите в аккаунт для Cloud Vision OCR');

            const imageBase64 = await compressImageToDataUrl(file, 1280, 0.82);
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 45000);

            try {
                const baseSbUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
                const resp = await fetch(`${baseSbUrl}/functions/v1/smooth-service`, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${session.access_token}`
                    },
                    body: JSON.stringify({
                        action: 'ocr',
                        imageBase64
                    })
                });

                const rawText = await resp.text();
                let data = null;
                try { data = JSON.parse(rawText); } catch (_) {}

                if (!resp.ok) {
                    throw new Error(data?.error || `HTTP ${resp.status}${rawText ? ': ' + rawText.slice(0, 100) : ''}`);
                }

                if (typeof data?._veriscan?.credits === 'number') {
                    if (!currentProfile) currentProfile = { user_id: currentUser.id };
                    currentProfile.credits = data._veriscan.credits;
                    updateCreditsUI();
                } else {
                    await loadUserProfile();
                }

                return String(data?.extractedText || '').replace(/^```[\w]*\n?|\n?```$/g, '').trim();
            } catch (err) {
                if (err?.name === 'AbortError') throw new Error('Таймаут Cloud Vision (45 сек)');
                throw err;
            } finally {
                clearTimeout(timeoutId);
            }
        }

        async function extractTextWithVisionAPI(file) {
            const imageBase64 = await compressImageToDataUrl(file, 1280, 0.82);
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 45000);

            try {
                const resp = await fetch(state.config.endpoint.trim(), {
                    method: 'POST',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${state.config.apiKey.trim()}`
                    },
                    body: JSON.stringify({
                        model: state.config.model.trim() || 'gpt-4o-mini',
                        temperature: 0,
                        max_tokens: 2048,
                        messages: [{
                            role: 'user',
                            content: [
                                { type: 'text', text: OCR_VISION_PROMPT },
                                { type: 'image_url', image_url: { url: imageBase64 } }
                            ]
                        }]
                    })
                });

                if (!resp.ok) {
                    const errBody = await resp.text().catch(() => '');
                    throw new Error(`HTTP ${resp.status}${errBody ? ': ' + errBody.slice(0, 90) : ''}`);
                }

                const data = await resp.json();
                return String(data?.choices?.[0]?.message?.content || '')
                    .replace(/^```[\w]*\n?|\n?```$/g, '')
                    .trim();
            } catch (err) {
                if (err?.name === 'AbortError') throw new Error('Таймаут Vision API (45 сек)');
                throw err;
            } finally {
                clearTimeout(timeoutId);
            }
        }

        function classifyScore(score) {
            if (score >= 65) return 'ai';
            if (score >= 36) return 'mixed';
            return 'human';
        }

        function detectContentType(text) {
            const detectors = [
                window.VeriScanLanguages?.cpp,
                window.VeriScanLanguages?.python,
                window.VeriScanLanguages?.pascal,
                window.VeriScanLanguages?.javascript,
                window.VeriScanLanguages?.html,
                window.VeriScanLanguages?.java
            ].filter(Boolean);
            const ranked = detectors.map(language => ({ ...language, hits: language.score(text) }));
            const maxHits = Math.max(0, ...ranked.map(language => language.hits));
            const codePunct = (text.match(/[{}();=]/g) || []).length;
            const isCode = maxHits >= 2 || (maxHits >= 1 && codePunct >= 3);

            if (!isCode) return { isCode: false, lang: 'Текст', ext: 'txt' };
            const bestMatch = ranked.find(language => language.hits === maxHits);
            return { isCode: true, lang: bestMatch.lang, ext: bestMatch.ext };
        }
        function inspectOperatorSpacing(codeText) {
            const rawLines = codeText.split(/\\r\\n|\\r|\\n/);
            let wellSpacedOps = 0;
            const slitki = [];

            for (const rawLine of rawLines) {
                const t = rawLine.trim();
                if (!t || t.startsWith('#') || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) continue;

                let clean = t.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""').replace(/\/\/.*$/, '').replace(/#.*$/, '');
                clean = clean
                    .replace(/\b(vector|set|map|unordered_map|unordered_set|pair|queue|stack|priority_queue|deque|List|Dict|Tuple|Optional|Set|Array|Promise)\s*<[^>]+>/g, '$1_TPL')
                    .replace(/<\/?[a-zA-Z][a-zA-Z0-9-]*[^>]*>/g, 'HTML_TAG');

                const cleanNoKwargs = clean.replace(/([,(]\s*)([a-zA-Z_]\w*)=([a-zA-Z0-9_"'\[\(\{])/g, (full, pre, k, val) => {
                    if (pre.startsWith('(') || pre.includes(' ')) return `${pre}${k} __KW__ ${val}`;
                    return full;
                });

                const spaced = cleanNoKwargs.match(/\s(===|!==|==|!=|>=|<=|>>|<<|\+=|-=|\*=|\/=|&&|\|\||=>|->|:=|=|\+|\-|\*)\s/g) || [];
                wellSpacedOps += spaced.length;

                const opMatches = cleanNoKwargs.match(/[a-zA-Z0-9_)\]]\s*(===|!==|==|!=|>=|<=|>>|<<|\+=|-=|\*=|&&|\|\||:=|=|<|>|\+|\-|\*)\s*[a-zA-Z0-9_(\[!]/g) || [];
                for (const m of opMatches) {
                    if (!/\s(===|!==|==|!=|>=|<=|>>|<<|\+=|-=|\*=|&&|\|\||:=|=|<|>|\+|\-|\*)\s/.test(m)) {
                        if (!/[a-zA-Z0-9_]-[a-zA-Z0-9_]/.test(m.replace(/\b\d+-[a-zA-Z_]/g, ''))) slitki.push(m.trim());
                    }
                }

                (clean.match(/\b(if|for|while|switch|catch)\(|\)\{|\}else\{/g) || []).forEach(x => slitki.push(x));
                (clean.match(/[a-zA-Z0-9_\)],[a-zA-Z0-9_\(]/g) || []).forEach(x => slitki.push(x));
            }

            const total = wellSpacedOps + slitki.length;
            const cleanSpacingRatio = total > 0 ? Math.round((wellSpacedOps / total) * 100) : 100;
            return { wellSpacedOps, slitkiCount: slitki.length, slitkiExamples: Array.from(new Set(slitki)).slice(0, 6), cleanSpacingRatio };
        }

        const INFORMATICS_HUMAN_CONSTRUCTS = [
            /#include\s*<bits\/stdc\+\+\.h>/, /#include\s*<iostream>/, /using\s+namespace\s+std\s*;/,
            /ios_base::sync_with_stdio/, /cin\.tie\s*\(/, /cin\s*>>/, /cout\s*<</,
            /\b(scanf|printf|freopen)\s*\(/, /map\s*\(\s*int\s*,\s*input\s*\(\s*\)\.split/,
            /sys\.stdin\.readline/, /\b(readln|writeln|longint)\b/i, /\bint\s+main\s*\(/
        ];
        const INFORMATICS_SHORT_VARS_REGEX = /\b(n|m|k|t|q|a|b|c|d|x|y|z|i|j|l|r|mid|ans|res|cnt|cur|tmp|dp|adj|used|vis|mx|mn|inf|mod|mas|kvo|sum)\b/g;
        const AI_TUTORIAL_COMMENTS_REGEX = /^\s*(#|\/\/)\s*(Инициализируем|Проверяем|Проходим|Возвращаем|Вычисляем|Обновляем|Считываем|Создаем|Добавляем|Находим|Сортируем|Выводим)\b/i;
        const AI_PREPOSITIONS = [
            'в современном мире', 'для того чтобы', 'в случае если', 'с целью', 'в качестве',
            'на основе', 'в зависимости от', 'при помощи', 'с помощью', 'в рамках',
            'несмотря на то что', 'таким образом', 'в заключение', 'следовательно',
            'более того', 'кроме того', 'во-первых', 'во-вторых', 'подводя итог',
            'важно отметить', 'стоит подчеркнуть', 'ключевую роль', 'ключевой аспект',
            'представляет собой', 'можно с уверенностью сказать', 'существенно снизить'
        ];
        const HUMAN_SHORT_NOTES_REGEX = /\/\/\s*(fix|test|todo|hack|костыль|поправить|потом|тут|вручную|проверить)|#\s*(fix|test|todo|костыль|поправить|тут|вручную|проверить)/i;

        function detectInformaticsHumanSignals(codeText) {
            const constructsFound = [];
            for (const rx of INFORMATICS_HUMAN_CONSTRUCTS) {
                const m = codeText.match(rx);
                if (m) constructsFound.push(m[0].trim());
            }
            const stripped = codeText.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""').replace(/\/\/.*$/gm, '').replace(/#.*$/gm, '');
            const shortVars = Array.from(new Set(stripped.match(INFORMATICS_SHORT_VARS_REGEX) || []));
            return { constructsFound, shortVars, isStrongCompetitive: constructsFound.length >= 2 || (constructsFound.length >= 1 && shortVars.length >= 4) || shortVars.length >= 6 };
        }

        function buildSmartSegments(text, isCode) {
            const rawBlocks = text.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
            if (!isCode) {
                const segs = [];
                for (const block of rawBlocks) {
                    const sentences = block.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [block];
                    if (sentences.length > 4) {
                        for (let i = 0; i < sentences.length; i += 2) {
                            const chunk = sentences.slice(i, i + 2).join(' ').trim();
                            if (chunk) segs.push(chunk);
                        }
                    } else segs.push(block);
                }
                return segs.length ? segs : [text.trim()];
            }
            if (rawBlocks.length >= 2) {
                const merged = [];
                for (const blk of rawBlocks) {
                    const lineCount = blk.split(/\n/).length;
                    const startsNewDef = /^(\/\*\*|#|\/\/|def\s|class\s|function\s|int\s+main|void\s+|const\s+\w+\s*=\s*\(|export\s)/.test(blk);
                    if (merged.length > 0 && lineCount <= 2 && !startsNewDef && !blk.startsWith('return') && !blk.startsWith('cout') && !blk.startsWith('print')) {
                        merged[merged.length - 1] += '\n\n' + blk;
                    } else merged.push(blk);
                }
                return merged;
            }
            const lines = text.split(/\r\n|\r|\n/);
            const chunks = [];
            let current = [];
            for (const line of lines) {
                if (current.length >= 6 && /^\s*(def\s|class\s|function\s|int\s+main|\/\/|#|\/\*\*)/.test(line)) {
                    chunks.push(current.join('\n').trim());
                    current = [line];
                } else current.push(line);
            }
            if (current.length) chunks.push(current.join('\n').trim());
            return chunks.filter(Boolean);
        }

        function scoreCodeSegment(segText) {
            const lower = segText.toLowerCase();
            const ops = inspectOperatorSpacing(segText);
            const inf = detectInformaticsHumanSignals(segText);
            const lines = segText.split(/\r\n|\r|\n/);
            const reasonsAi = [], reasonsHuman = [];
            let delta = 0, evidence = 0;

            if (inf.constructsFound.length > 0) {
                delta -= Math.min(38, 18 + inf.constructsFound.length * 8);
                evidence += 0.55;
                reasonsHuman.push(`олимпиадные конструкции (${inf.constructsFound.slice(0, 3).join(', ')})`);
            }
            if (inf.shortVars.length >= 3) {
                delta -= Math.min(30, 12 + inf.shortVars.length * 3);
                evidence += 0.45;
                reasonsHuman.push(`короткие математические переменные (${inf.shortVars.slice(0, 5).join(', ')})`);
            }
            if (ops.slitkiCount >= 2) {
                delta -= Math.min(42, 18 + ops.slitkiCount * 5);
                evidence += 0.55;
                reasonsHuman.push(`компактные «слитки» операторов (${ops.slitkiExamples.slice(0, 3).join(', ')})`);
            } else if (ops.slitkiCount === 1) {
                delta -= 14; evidence += 0.35;
                reasonsHuman.push(`слиток без пробелов (${ops.slitkiExamples[0]})`);
            } else if (ops.wellSpacedOps >= 2 && inf.constructsFound.length === 0 && inf.shortVars.length < 3) {
                delta += 26; evidence += 0.4;
                reasonsAi.push(`100% стерильные пробелы вокруг операторов (${ops.wellSpacedOps}/${ops.wellSpacedOps})`);
            }

            const verboseAcademicIds = Array.from(new Set(
                (segText.match(/\b([a-z]{4,}_[a-z]{3,}_[a-z]{2,}|[a-z]{4,}_[a-z]{4,}|[a-z]{4,}[A-Z][a-z]{4,}[A-Z][a-z]+)\b/g) || [])
                    .filter(id => !/^(ios_base|sync_with_stdio|unordered_map|unordered_set|priority_queue)$/i.test(id))
            ));
            const hasTypeHints = /:\s*(List|Dict|Optional|Tuple|Set|int|float|str|bool|object)\b|->\s*(Dict|List|Optional|Tuple|int|float|str|bool|None)/.test(segText);
            const hasDocstring = /\/\*\*[\s\S]*?\*\/|"""[\s\S]*?"""/.test(segText);

            if (verboseAcademicIds.length >= 2) {
                delta += Math.min(32, 16 + verboseAcademicIds.length * 4); evidence += 0.45;
                reasonsAi.push(`длинный академический нейминг (${verboseAcademicIds.slice(0, 3).join(', ')})`);
            }
            if (hasTypeHints) { delta += 22; evidence += 0.4; reasonsAi.push('строгие аннотации типов (Type Hints)'); }
            if (hasDocstring) { delta += 22; evidence += 0.4; reasonsAi.push('оформленный Docstring / JSDoc'); }

            const tutorialComments = lines.filter(l => AI_TUTORIAL_COMMENTS_REGEX.test(l));
            const shortHumanNotes = lines.filter(l => HUMAN_SHORT_NOTES_REGEX.test(l));
            const prepHits = AI_PREPOSITIONS.filter(p => lower.includes(p));

            if (tutorialComments.length > 0) {
                delta += Math.min(30, 16 + tutorialComments.length * 7); evidence += 0.45;
                reasonsAi.push(`учебные комментарии к очевидным шагам (${tutorialComments.length} шт.)`);
            }
            if (prepHits.length > 0) { delta += 16; evidence += 0.3; reasonsAi.push(`канцелярские связки («${prepHits[0]}»)`); }
            if (shortHumanNotes.length > 0) { delta -= 24; evidence += 0.4; reasonsHuman.push(`рабочая заметка программиста («${shortHumanNotes[0].trim()}»)`); }

            const localScore = Math.max(4, Math.min(97, Math.round(50 + delta)));
            const strength = Math.min(1, evidence);
            const reason = localScore >= 65
                ? (reasonsAi.join('; ') || 'стерильное форматирование и шаблонная структура ИИ')
                : localScore <= 35
                    ? (reasonsHuman.join('; ') || 'живой информатический стиль без шаблонов ИИ')
                    : ([...reasonsAi.slice(0, 1), ...reasonsHuman.slice(0, 1)].join(' + ') || 'сочетание чистого шаблона и ручных правок');
            return { localScore, strength, reason };
        }

        function inspectHumanTextErrors(text) {
            const signals = [];
            let penalty = 0;
            const raw = String(text || '');

            // Убираем URL, домены и стандартные сокращения, чтобы не было ложных срабатываний
            const cleaned = raw
                .replace(/https?:\/\/\S+|\S+\.(?:ru|com|net|org|io|kz|py|cpp|js|html|txt|pdf|docx)(?=$|[^a-zA-Z0-9])/gi, ' ')
                .replace(/(?:^|[^а-яёА-ЯЁ])(?:т\.д|т\.е|т\.п|и\.о|к\.т\.н|д\.т\.н|н\.э|в\.в)\./gi, ' ');

            // 1. Нет пробела после знака препинания (например: использовать.Людям, надо.Начнем)
            const missingSpaces = cleaned.match(/[а-яА-ЯёЁ]{2,}[.!?,;:][А-ЯЁа-яё]{2,}/g) || [];
            if (missingSpaces.length > 0) {
                penalty += Math.min(40, 22 + (missingSpaces.length - 1) * 12);
                signals.push(`нет пробела после знака препинания (${missingSpaces.slice(0, 3).join(', ')})`);
            }

            // 2. Начало текста или абзаца со строчной буквы
            const paras = raw.split(/\r\n|\r|\n/).map(p => p.trim()).filter(p => p.length > 12);
            const lowerStarts = paras.filter(p => /^[а-яё]/.test(p));
            if (lowerStarts.length > 0) {
                penalty += Math.min(24, 14 + (lowerStarts.length - 1) * 8);
                signals.push(`начало абзаца со строчной буквы (${lowerStarts.length} шт.)`);
            }

            // 3. Типичная человеческая ошибка -тся/-ться после глаголов, требующих инфинитива
            const tsyaRegex = /(?:^|[^а-яёА-ЯЁ])((?:надо|нужно|можно|нельзя|перестать|начать|должны|должен|должна|хочу|хочет|хотят|будем|будут|может|могут|стоит)\s+(?:[а-яёА-ЯЁ-]+\s+){0,3}[а-яёА-ЯЁ]{3,}(?:и|а|я|у|ы|о)тся)(?=$|[^а-яёА-ЯЁ])/gi;
            const tsyaMatches = [];
            let tm;
            while ((tm = tsyaRegex.exec(raw)) !== null) tsyaMatches.push(tm[1]);
            if (tsyaMatches.length > 0) {
                penalty += Math.min(32, 18 + (tsyaMatches.length - 1) * 8);
                signals.push(`ошибка -тся/-ться («${tsyaMatches[0]}»)`);
            }

            // 4. Пропуск обязательных запятых перед союзами (без ложных срабатываний на «для того чтобы»)
            const commaRegex = /(?:^|[^а-яёА-ЯЁ])([а-яёА-ЯЁ]{3,}\s+(?:а\s+также|а\s+так\s+же|ведь|потому\s+что|раньше\s+чем|больше\s+чем|меньше\s+чем|лучше\s+чем|хуже\s+чем)|(?:понимают|понимает|знают|знает|думают|думает|говорят|говорит|видят|видит|считают|считает|с\s+того)\s+что)(?=$|[^а-яёА-ЯЁ])/gi;
            const commaMatches = [];
            let cm;
            while ((cm = commaRegex.exec(raw)) !== null) commaMatches.push(cm[1]);
            if (commaMatches.length >= 2) {
                penalty += Math.min(30, 14 + commaMatches.length * 4);
                signals.push(`пропуск обязательных запятых (${commaMatches.length} шт.)`);
            } else if (commaMatches.length === 1) {
                penalty += 10;
                signals.push(`пропуск запятой («${commaMatches[0]}»)`);
            }

            // 5. Раздельное/школьное написание союзов и наречий («что бы», «а так же», «по уважительнее»)
            const splitRegex = /(?:^|[^а-яёА-ЯЁ])(что\s+бы\s+(?:я|ты|он|она|мы|вы|они|люди|дети|все|никто|не)|(?:а|и)\s+так\s+же(?!\s+как)|по\s+(?:уважительнее|быстрее|лучше|больше|меньше|чаще|аккуратнее|бережнее|внимательнее|ответственнее|скорее|проще))(?=$|[^а-яёА-ЯЁ])/gi;
            const splitMatches = [];
            let sm;
            while ((sm = splitRegex.exec(raw)) !== null) splitMatches.push(sm[1]);
            if (splitMatches.length > 0) {
                penalty += Math.min(26, 14 + (splitMatches.length - 1) * 6);
                signals.push(`живое раздельное написание («${splitMatches[0]}»)`);
            }

            return { penalty: Math.min(75, penalty), signals, count: signals.length };
        }

        function scoreTextSegment(segText) {
            const lower = segText.toLowerCase();
            const reasonsAi = [], reasonsHuman = [];
            let delta = 0, evidence = 0;

            const humanErr = inspectHumanTextErrors(segText);
            if (humanErr.penalty > 0) {
                delta -= humanErr.penalty;
                evidence += Math.min(0.95, 0.35 + humanErr.count * 0.2);
                reasonsHuman.push(...humanErr.signals.slice(0, 3));
            }

            const prepHits = AI_PREPOSITIONS.filter(p => lower.includes(p));
            if (prepHits.length >= 2) {
                delta += Math.min(46, 20 + prepHits.length * 10); evidence += 0.6;
                reasonsAi.push(`клише и предлоги ИИ («${prepHits.slice(0, 3).join('», «')}»)`);
            } else if (prepHits.length === 1) {
                delta += 24; evidence += 0.4; reasonsAi.push(`конструкция ИИ «${prepHits[0]}»`);
            }

            if (/\u2014/.test(segText) && /«[^»]+»/.test(segText)) {
                delta += 8; evidence += 0.15;
                reasonsAi.push('сочетание кавычек «ёлочек» и длинного тире — (+8%)');
            }
            if (/[!?]{2,}|\)\)/.test(segText)) { delta -= 28; evidence += 0.45; reasonsHuman.push('эмоциональная пунктуация (!! / )))'); }
            if (/  +/.test(segText.trim()) || /\s-\s/.test(segText)) { delta -= 18; evidence += 0.35; reasonsHuman.push('неровная ручная пунктуация'); }

            const sentences = (segText.match(/[^.!?]+[.!?]+/g) || [segText]).map(s => s.trim().split(/\s+/).length).filter(n => n > 2);
            if (sentences.length >= 4 && humanErr.count === 0) {
                const mean = sentences.reduce((a, b) => a + b, 0) / sentences.length;
                const std = Math.sqrt(sentences.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / sentences.length);
                const cv = mean > 0 ? std / mean : 0;
                if (cv < 0.30) { delta += 16; evidence += 0.25; reasonsAi.push('ровный монотонный ритм предложений'); }
                else if (cv > 0.50) { delta -= 18; evidence += 0.25; reasonsHuman.push('естественная вариативность длины предложений'); }
            }

            let localScore = Math.max(4, Math.min(97, Math.round(50 + delta)));
            if (humanErr.count >= 2 && prepHits.length === 0) {
                localScore = Math.min(localScore, 14);
            }
            const strength = Math.min(1, evidence);
            const reason = localScore >= 65
                ? (reasonsAi.join('; ') || 'выровненный академический стиль и предложные связки')
                : localScore <= 35
                    ? (reasonsHuman.join('; ') || 'живая авторская речь и естественный ритм')
                    : ([...reasonsAi.slice(0, 1), ...reasonsHuman.slice(0, 1)].join(' + ') || 'смешение сгенерированного каркаса с ручными правками');
            return { localScore, strength, reason };
        }

        function analyzeLocally(rawText) {
            const info = detectContentType(rawText);
            const isCode = info.isCode;
            const lines = rawText.split(/\r\n|\r|\n/);
            const lowerAll = rawText.toLowerCase();
            const ops = inspectOperatorSpacing(rawText);
            const inf = isCode ? detectInformaticsHumanSignals(rawText) : { constructsFound: [], shortVars: [], isStrongCompetitive: false };

            const inlineDoubleSpaces = lines.reduce((acc, l) => acc + ((l.trim().match(/ {2,}/g) || []).length), 0);
            const hasTabs = /\t/.test(rawText);
            const spaceIndented = lines.filter(l => /^ {2,}/.test(l));
            const uniformIndents = spaceIndented.filter(l => { const n = l.match(/^ +/)[0].length; return n % 4 === 0 || n % 2 === 0; }).length;
            const indentRatio = spaceIndented.length > 0 ? Math.round((uniformIndents / spaceIndented.length) * 100) : 100;

            const foundPreps = AI_PREPOSITIONS.filter(p => lowerAll.includes(p));
            const tutorialComments = lines.filter(l => AI_TUTORIAL_COMMENTS_REGEX.test(l));
            const shortHumanNotes = lines.filter(l => HUMAN_SHORT_NOTES_REGEX.test(l));
            const docstringCount = (rawText.match(/\/\*\*[\s\S]*?\*\/|"""[\s\S]*?"""/g) || []).length;
            const commentLines = lines.filter(l => /^\s*(#|\/\/)/.test(l));
            const hasEmDash = /\u2014/.test(rawText);
            const hasGuillemets = /«[^»]+»/.test(rawText);

            const allSentences = (rawText.match(/[^.!?]+[.!?]+/g) || []).map(s => s.trim().split(/\s+/).length).filter(n => n > 2);
            let burstinessCV = 0.35;
            if (allSentences.length >= 3) {
                const mean = allSentences.reduce((a, b) => a + b, 0) / allSentences.length;
                const std = Math.sqrt(allSentences.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / allSentences.length);
                burstinessCV = mean > 0 ? std / mean : 0.35;
            }

            let docPrior = 50;
            if (isCode) {
                if (inf.isStrongCompetitive) docPrior -= 34;
                else if (inf.constructsFound.length > 0 || inf.shortVars.length >= 3) docPrior -= 18;
                if (ops.slitkiCount >= 3) docPrior -= 24;
                else if (ops.slitkiCount === 0 && ops.wellSpacedOps >= 4 && !inf.isStrongCompetitive) docPrior += 26;
                if (docstringCount > 0) docPrior += 16;
                if (tutorialComments.length >= 2) docPrior += 18;
                if (/:\s*(List|Dict|Optional|Tuple|int|float|str)\b/.test(rawText)) docPrior += 18;
                if (shortHumanNotes.length > 0) docPrior -= 16;
            } else {
                const humanErr = inspectHumanTextErrors(rawText);
                docPrior += Math.min(40, foundPreps.length * 10);
                if (hasEmDash && hasGuillemets) docPrior += 8;
                if (allSentences.length >= 5 && humanErr.count === 0) {
                    if (burstinessCV < 0.32) docPrior += 14;
                    else if (burstinessCV > 0.50) docPrior -= 16;
                }
                if (inlineDoubleSpaces > 0) docPrior -= 14;
                if (/[!?]{2,}/.test(rawText)) docPrior -= 22;
                if (humanErr.penalty > 0) docPrior -= humanErr.penalty;
            }
            docPrior = Math.max(5, Math.min(96, Math.round(docPrior)));

            const rawSegs = buildSmartSegments(rawText, isCode);
            const segments = rawSegs.map(segText => {
                const evalRes = isCode ? scoreCodeSegment(segText) : scoreTextSegment(segText);
                const localWeight = evalRes.strength >= 0.45 ? 0.86 : (evalRes.strength >= 0.25 ? 0.70 : 0.45);
                const blended = Math.max(4, Math.min(97, Math.round(evalRes.localScore * localWeight + docPrior * (1 - localWeight))));
                return { text: segText, score: blended, status: classifyScore(blended), reason: evalRes.reason };
            });

            const { aiProbability, distribution } = computeWeightedStats(segments);

            const textHumanErr = isCode ? { penalty: 0, signals: [], count: 0 } : inspectHumanTextErrors(rawText);
            const factorSpacing = isCode
                ? (ops.slitkiCount === 0 && !inf.isStrongCompetitive ? 94 : Math.max(8, ops.cleanSpacingRatio - ops.slitkiCount * 6 - (inf.isStrongCompetitive ? 20 : 0)))
                : (textHumanErr.count > 0 ? Math.max(6, 22 - textHumanErr.count * 4) : (inlineDoubleSpaces === 0 && hasEmDash && hasGuillemets ? 86 : (inlineDoubleSpaces > 0 ? 22 : 58)));
            const factorNaming = isCode
                ? Math.max(6, Math.min(96, 52 + (/:\s*(List|Dict|Optional|Tuple|int|float|str)\b/.test(rawText) ? 26 : 0) + (docstringCount * 14) - (inf.shortVars.length * 6) - (inf.constructsFound.length * 8)))
                : Math.max(6, Math.min(96, 42 + foundPreps.length * 12 - textHumanErr.penalty));
            const factorComments = isCode
                ? Math.max(6, Math.min(96, 48 + (tutorialComments.length * 16) + (docstringCount * 16) + (foundPreps.length * 12) - (shortHumanNotes.length * 22) - (commentLines.length === 0 && inf.isStrongCompetitive ? 28 : 0)))
                : Math.max(6, Math.min(96, 45 + foundPreps.length * 11 - textHumanErr.penalty));
            const factorStructure = isCode
                ? Math.max(8, Math.min(96, Math.round(indentRatio * 0.65 + (ops.slitkiCount === 0 ? 25 : 0) - (inf.isStrongCompetitive ? 32 : 0) - (hasTabs ? 18 : 0))))
                : (textHumanErr.count > 0 ? Math.max(8, 24 - textHumanErr.count * 3) : (allSentences.length >= 5 && burstinessCV < 0.32 ? 91 : (burstinessCV > 0.50 ? 22 : 52)));

            const sterilityScore = Math.round((factorSpacing + factorStructure) / 2);

            const formattingMetrics = [
                { label: 'Отступы и табуляция', value: hasTabs ? 'Смешанные (Tab + пробелы)' : `${indentRatio}% ровных (2/4 пробела)`, status: !hasTabs && indentRatio >= 95 && !inf.isStrongCompetitive ? 'ai' : 'human', detail: hasTabs ? 'Смешивание табов и пробелов характерно для ручного набора.' : 'Равномерные отступы по стандарту форматирования.' },
                { label: isCode ? 'Пробелы вокруг операторов / «слитки»' : 'Двойные пробелы в тексте', value: isCode ? (ops.slitkiCount === 0 ? `0 слитков (${ops.wellSpacedOps} идеальных)` : `${ops.slitkiCount} слитков (${ops.slitkiExamples.slice(0, 2).join(', ')})`) : (inlineDoubleSpaces === 0 ? '0 двойных пробелов' : `${inlineDoubleSpaces} шт.`), status: isCode ? (ops.slitkiCount === 0 ? 'ai' : (ops.slitkiCount === 1 ? 'mixed' : 'human')) : (inlineDoubleSpaces === 0 ? 'ai' : 'human'), detail: isCode ? (ops.slitkiCount === 0 ? 'Все операторы окружены пробелами.' : 'Компактная запись без пробелов вокруг операторов — признак человека.') : 'Отсутствие случайных двойных пробелов.' },
                { label: 'Проверка типографики', value: isCode ? 'Отключено для кода (0 баллов)' : (hasEmDash && hasGuillemets ? 'Пара «» + — (+8% макс.)' : 'Нейтральная (<> "" ., игнорируются)'), status: 'human', detail: isCode ? 'Символы <> "" ., ; в коде и C++ шаблонах никогда не считаются типографикой ИИ.' : 'Обычные скобки и кавычки исключены; учитывается только пара «ёлочки» + длинное тире —.' },
                { label: isCode ? 'Информатические конструкции' : 'Ритм предложений (Burstiness)', value: isCode ? (inf.constructsFound.length ? `Найдено: ${inf.constructsFound.slice(0, 2).join(', ')}` : 'Академический стиль') : `Коэфф. CV: ${burstinessCV.toFixed(2)}`, status: isCode ? (inf.constructsFound.length > 0 ? 'human' : 'ai') : (burstinessCV < 0.32 ? 'ai' : (burstinessCV > 0.50 ? 'human' : 'mixed')), detail: isCode ? (inf.constructsFound.length > 0 ? 'Олимпиадные директивы и потоковый ввод/вывод указывают на человека.' : 'Отсутствуют характерные для олимпиадной информатики сокращения.') : 'Коэффициент < 0.32 указывает на монотонный ритм нейросети.' }
            ];

            const placementDesc = isCode
                ? `Найдено ${docstringCount} docstring, ${tutorialComments.length} учебных комментариев ИИ и ${shortHumanNotes.length} рабочих заметок программиста.`
                : `Абзацная структура: ${rawSegs.length} смысловых блоков с проверкой вводных связок.`;

            const lexicalMarkers = [];
            inf.constructsFound.slice(0, 4).forEach(c => lexicalMarkers.push({ text: c, kind: 'human', category: 'Информатика (Человек)' }));
            if (inf.shortVars.length >= 2) lexicalMarkers.push({ text: `Переменные: ${inf.shortVars.slice(0, 5).join(', ')}`, kind: 'human', category: 'Математический нейминг' });
            ops.slitkiExamples.slice(0, 4).forEach(s => lexicalMarkers.push({ text: s, kind: 'human', category: 'Операторный слиток' }));
            shortHumanNotes.slice(0, 3).forEach(n => lexicalMarkers.push({ text: n.trim(), kind: 'human', category: 'Заметка автора' }));
            textHumanErr.signals.slice(0, 4).forEach(sig => lexicalMarkers.push({ text: sig, kind: 'human', category: 'Живые ошибки автора' }));
            foundPreps.slice(0, 5).forEach(p => lexicalMarkers.push({ text: p, kind: 'ai', category: 'Предлог / союз ИИ' }));
            tutorialComments.slice(0, 3).forEach(tc => lexicalMarkers.push({ text: tc.trim(), kind: 'ai', category: 'Учебный комментарий ИИ' }));
            if (/:\s*(List|Dict|Optional|Tuple|int|float|str)\b/.test(rawText)) lexicalMarkers.push({ text: 'Type Hints (: int / List[...])', kind: 'ai', category: 'Аннотации типов ИИ' });
            if (isCode && ops.slitkiCount === 0 && ops.wellSpacedOps >= 3 && !inf.isStrongCompetitive) lexicalMarkers.push({ text: `0 слитков (${ops.cleanSpacingRatio}% пробелы)`, kind: 'ai', category: 'Стерильное форматирование' });

            let verdictTitle = 'Смешанное авторство';
            let verdictSummary = `Документ сочетает сгенерированные фрагменты (${distribution.ai}%), смешанные блоки (${distribution.mixed}%) и ручные правки (${distribution.human}%).`;
            if (aiProbability >= 65) {
                verdictTitle = 'Высокая вероятность ИИ';
                verdictSummary = isCode
                    ? `Код на ${aiProbability}% соответствует генерации ИИ: академические многословные имена переменных, строгая типизация, учебные комментарии и 100% стерильные пробелы вокруг операторов.`
                    : `Текст на ${aiProbability}% соответствует стилю ИИ: высокая плотность канцелярских предлогов и клише («${foundPreps.slice(0, 2).join('», «')}») при монотонном ритме предложений.`;
            } else if (aiProbability <= 35) {
                verdictTitle = 'Написано человеком';
                verdictSummary = isCode
                    ? `Код написан человеком (${aiProbability}% ИИ): присутствуют информатические конструкции (${inf.constructsFound.slice(0, 2).join(', ') || 'компактный синтаксис'}), короткие переменные (${inf.shortVars.slice(0, 4).join(', ') || 'i, n, ans'}) и ${ops.slitkiCount} операторных «слитков».`
                    : `Естественный авторский текст (${aiProbability}% ИИ): живая структура предложений без шаблонных вводных связок ИИ.`;
            }

            return {
                aiProbability, contentType: isCode ? `Программный код (${info.lang})` : 'Текст', verdictTitle, verdictSummary, distribution,
                xaiFactors: [
                    { label: 'Синтаксис и операторные «слитки»', score: factorSpacing },
                    { label: 'Именование переменных и типизация', score: factorNaming },
                    { label: 'Комментарии и речевые связки', score: factorComments },
                    { label: 'Структура алгоритма / Ритм текста', score: factorStructure }
                ],
                formatting: {
                    sterilityScore,
                    summary: isCode ? `Язык: ${info.lang}. Пробелы вокруг операторов: ${ops.cleanSpacingRatio}% (${ops.slitkiCount} слитков). Типографика отключена (символы <> "" ., ; не штрафуются).` : `Двойных пробелов: ${inlineDoubleSpaces}. Коэффициент ритма (Burstiness CV): ${burstinessCV.toFixed(2)}. Символы <> "" ., игнорируются.`,
                    metrics: formattingMetrics
                },
                commentForensics: {
                    placement: placementDesc,
                    prepositions: foundPreps.length ? foundPreps.slice(0, 7) : ['Канцелярских предлогов ИИ не найдено'],
                    verbsAndPatterns: tutorialComments.length ? tutorialComments.slice(0, 4).map(c => c.trim()) : (shortHumanNotes.length ? shortHumanNotes.map(n => n.trim()) : (inf.constructsFound.length ? inf.constructsFound.slice(0, 4) : ['Нейтральный технический стиль']))
                },
                lexicalMarkers,
                reverseQA: buildReverseQA(segments, isCode),
                defenseQuestions: generateDefenseQuestions(rawText, isCode, state.defenseRotation),
                segments
            };
        }

        function computeWeightedStats(segments) {
            if (!segments || !segments.length) return { aiProbability: 50, distribution: { ai: 0, mixed: 100, human: 0 } };
            let totalChars = 0, weightedScoreSum = 0, aiChars = 0, mixedChars = 0, humanChars = 0;
            for (const s of segments) {
                const len = Math.max(10, (s.text || '').length);
                const sc = Math.max(1, Math.min(99, Number(s.score) || 50));
                s.score = sc; s.status = classifyScore(sc);
                totalChars += len; weightedScoreSum += sc * len;
                if (s.status === 'ai') aiChars += len;
                else if (s.status === 'mixed') mixedChars += len;
                else humanChars += len;
            }
            const aiPct = Math.round((aiChars / totalChars) * 100);
            const humanPct = Math.round((humanChars / totalChars) * 100);
            let mixedPct = Math.max(0, 100 - aiPct - humanPct);
            const fixedAi = aiPct + humanPct + mixedPct !== 100 ? Math.max(0, 100 - humanPct - mixedPct) : aiPct;
            return { aiProbability: Math.max(1, Math.min(99, Math.round(weightedScoreSum / totalChars))), distribution: { ai: fixedAi, mixed: mixedPct, human: humanPct } };
        }

        function reconcileExternalReport(llmData, originalText) {
            const local = analyzeLocally(originalText);
            const merged = { ...local, ...llmData };
            if (Array.isArray(llmData.segments) && llmData.segments.length > 0) {
                merged.segments = llmData.segments.map(s => {
                    const sc = typeof s.score === 'number' ? s.score : (s.status === 'ai' ? 86 : (s.status === 'human' ? 16 : 50));
                    return { text: s.text || '', score: Math.max(1, Math.min(99, Math.round(sc))), status: classifyScore(sc), reason: s.reason || 'Оценка облачной модели' };
                }).filter(s => s.text.trim().length > 0);
            } else {
                merged.segments = local.segments;
            }

            const stats = computeWeightedStats(merged.segments);
            const rawCloudScore = Number(llmData.aiProbability);
            const cloudScore = Number.isFinite(rawCloudScore)
                ? Math.max(1, Math.min(99, Math.round(rawCloudScore)))
                : stats.aiProbability;
            const localScore = local.aiProbability;

            // Гибридная страховка: 75% Облачный ИИ + 25% VeriScan Core v5
            const origInfo = detectContentType(originalText);
            const textErrCheck = origInfo.isCode ? { penalty: 0, signals: [], count: 0 } : inspectHumanTextErrors(originalText);
            const hasStrongHumanErrors = !origInfo.isCode && textErrCheck.count >= 2;

            const strongConflict = (localScore <= 22 && cloudScore >= 65) || (localScore >= 85 && cloudScore <= 35);
            const cloudWeight = strongConflict ? 0.55 : 0.75;
            let finalScore = Math.max(3, Math.min(98, Math.round(cloudScore * cloudWeight + localScore * (1 - cloudWeight))));

            // Жесткое вето: если в русском тексте 2+ явных человеческих ошибки (нет пробелов после точек, -тся/-ться, пропуски запятых),
            // не позволяем облачной модели ошибочно записать ученика в ИИ из-за банальной школьной темы
            if (hasStrongHumanErrors) {
                const humanCap = textErrCheck.count >= 3 ? 12 : 22;
                finalScore = Math.min(finalScore, humanCap);
                merged.segments = merged.segments.map(s => {
                    const segCap = Math.min(s.score, humanCap + 6);
                    return { ...s, score: segCap, status: classifyScore(segCap) };
                });
                merged.distribution = computeWeightedStats(merged.segments).distribution;
            } else {
                merged.distribution = stats.distribution;
            }

            merged.aiProbability = finalScore;
            merged.verdictTitle = finalScore >= 65
                ? 'Высокая вероятность ИИ'
                : (finalScore <= 35 ? 'Написано человеком' : 'Смешанное авторство');

            const hybridNote = hasStrongHumanErrors
                ? `[Вето по живым ошибкам автора: ${textErrCheck.signals.slice(0, 2).join('; ')} → ${finalScore}%]`
                : `[Гибрид: Облако ${cloudScore}% + Core v5 ${localScore}% → ${finalScore}%]`;
            const baseSummary = String(merged.verdictSummary || local.verdictSummary || '').trim();
            merged.verdictSummary = (baseSummary.includes('[Гибрид:') || baseSummary.includes('[Вето по живым')) ? baseSummary : `${hybridNote} ${baseSummary}`;

            if (!Array.isArray(merged.xaiFactors) || merged.xaiFactors.length < 4) {
                merged.xaiFactors = local.xaiFactors;
            } else {
                merged.xaiFactors = merged.xaiFactors.slice(0, 4).map((f, idx) => {
                    const cVal = Number(f?.score);
                    const lVal = local.xaiFactors[idx]?.score ?? finalScore;
                    let blendedFactor = Number.isFinite(cVal)
                        ? Math.max(3, Math.min(98, Math.round(cVal * 0.75 + lVal * 0.25)))
                        : lVal;
                    if (hasStrongHumanErrors) {
                        blendedFactor = Math.min(blendedFactor, 18);
                    }
                    return { label: f?.label || local.xaiFactors[idx]?.label || 'Фактор', score: blendedFactor };
                });
            }

            if (!merged.formatting || !Array.isArray(merged.formatting.metrics) || !merged.formatting.metrics.length) merged.formatting = local.formatting;
            if (!merged.commentForensics) merged.commentForensics = local.commentForensics;
            if (!Array.isArray(merged.lexicalMarkers) || !merged.lexicalMarkers.length) merged.lexicalMarkers = local.lexicalMarkers;
            if (!Array.isArray(merged.reverseQA) || !merged.reverseQA.length) merged.reverseQA = local.reverseQA;
            if (!Array.isArray(merged.defenseQuestions) || !merged.defenseQuestions.length) merged.defenseQuestions = local.defenseQuestions;
            return merged;
        }

        function buildReverseQA(segments, isCode) {
            return segments.slice(0, 3).map((seg, idx) => {
                const excerpt = seg.text.length > 260 ? seg.text.slice(0, 260) + '…' : seg.text;
                let prompt = '';
                if (isCode) {
                    const fnMatch = seg.text.match(/(?:def|function)\s+([a-zA-Z0-9_]+)/);
                    if (fnMatch) prompt = `Напиши функцию ${fnMatch[1]} с аннотациями типов и подробными комментариями для решения задачи.`;
                    else if (/while\s*\(|for\s*\(|for\s+\w+\s+in/.test(seg.text)) prompt = 'Реализуй основной вычислительный цикл алгоритма с обновлением промежуточных переменных.';
                    else prompt = 'Напиши шаблон ввода-вывода и инициализации структур данных для решения олимпиадной задачи.';
                } else {
                    const keywords = seg.text.replace(/[.,!?;:«»"—()]/g, '').split(/\s+/).filter(w => w.length >= 6).slice(0, 4);
                    prompt = `Напиши структурированный абзац в академическом стиле, раскрыв тему: ${keywords.join(', ') || 'алгоритмическое мышление'}.`;
                }
                const conf = seg.status === 'ai' ? `${91 + (idx * 3) % 7}%` : (seg.status === 'mixed' ? '64%' : '22%');
                return { prompt, excerpt, confidence: conf };
            });
        }

        function generateDefenseQuestions(rawText, isCode, rotation = 0) {
            const lines = rawText.split(/\r\n|\r|\n/);
            const pool = [];
            if (isCode) {
                const rules = [
                    { regex: /long\s+long\s+mid\s*=\s*l\s*\+\s*\(\s*r\s*-\s*l\s*\)\s*\/\s*2|mid\s*=\s*\(\s*l\s*\+\s*r\s*\)\s*\/\s*2/, make: (m, line, num) => ({ target: `Бинарный поиск (mid) — строка ${num}`, snippet: line.trim(), question: `Зачем на строке ${num} середина считается как «l + (r - l) / 2», а не просто «(l + r) / 2»?`, expectedAnswer: `Формула l + (r - l) / 2 защищает от переполнения целочисленного типа при сложении больших границ l и r.`, keywords: ['переполнен', 'overflow', 'сумма', 'больш', 'границ', 'числ', 'тип'] }) },
                    { regex: /ios_base::sync_with_stdio\s*\(\s*false\s*\)/, make: (m, line, num) => ({ target: `Ускорение ввода-вывода — строка ${num}`, snippet: line.trim(), question: `Что делает «ios_base::sync_with_stdio(false)» на строке ${num} и какую функцию вывода после этого нельзя смешивать с cout?`, expectedAnswer: `Отключает синхронизацию потоков C++ (cin/cout) с потоками C (scanf/printf) для ускорения чтения больших входных данных.`, keywords: ['синхрониз', 'ускор', 'быстр', 'printf', 'scanf', 'поток', 'ввод'] }) },
                    { regex: /\bwhile\s*\(\s*([^)]+)\s*\)/, make: (m, line, num) => ({ target: `Цикл while (${m[1].trim()}) — строка ${num}`, snippet: line.trim(), question: `Объясните условие выхода из цикла «while (${m[1].trim()})» на строке ${num}: почему он не зациклится?`, expectedAnswer: `На каждой итерации границы сужаются (или очередь уменьшается), поэтому условие ${m[1].trim()} гарантированно станет ложным.`, keywords: ['границ', 'уменьш', 'очеред', 'итерац', 'услови', 'выход', 'сдвиг'] }) },
                    { regex: /\b(?:def|function)\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/, make: (m, line, num) => ({ target: `Функция ${m[1]}() — строка ${num}`, snippet: line.trim(), question: `Объясните логику функции «${m[1]}» (строка ${num}): какая у нее сложность по времени и что она вернет на пустом входе?`, expectedAnswer: `Автор должен назвать сложность алгоритма и объяснить обработку граничного случая при пустом массиве/графе.`, keywords: ['сложност', 'o(n', 'пуст', 'вернет', 'возвращает', 'массив', 'граф', 'цикл'] }) },
                    { regex: /map\s*\(\s*int\s*,\s*input\s*\(\s*\)\.split\s*\(\s*\)\s*\)/, make: (m, line, num) => ({ target: `Чтение данных map(int, input().split()) — строка ${num}`, snippet: line.trim(), question: `Что произойдет на строке ${num} при «map(int, input().split())», если в строке ввода окажется меньше чисел, чем переменных?`, expectedAnswer: `Возникнет исключение ValueError: not enough values to unpack.`, keywords: ['valueerror', 'ошибк', 'распаков', 'меньше', 'количеств', 'элемент'] }) },
                    { regex: /deque\s*\(\s*\[([^\]]+)\]\s*\)/, make: (m, line, num) => ({ target: `Очередь deque([${m[1]}]) — строка ${num}`, snippet: line.trim(), question: `Почему на строке ${num} использован «deque» и «popleft()», а не обычный «list» с «pop(0)»?`, expectedAnswer: `В deque удаление с начала popleft() работает за O(1), тогда как list.pop(0) работает за O(N).`, keywords: ['o(1)', 'o(n)', 'сдвиг', 'быстр', 'начал', 'очеред', 'сложност'] }) },
                    { regex: /\bfor\s*\(\s*int\s+(\w+)\s*=\s*0\s*;\s*\1\s*<\s*([^;]+);/, make: (m, line, num) => ({ target: `Цикл for по ${m[2].trim()} — строка ${num}`, snippet: line.trim(), question: `На строке ${num} цикл идет до «< ${m[2].trim()}». Что сломается, если заменить «<» на «<=»?`, expectedAnswer: `Произойдет выход за пределы массива (обращение к несуществующему индексу).`, keywords: ['выход', 'границ', 'индекс', 'ошибк', 'предел', 'память', 'массив'] }) }
                ];
                lines.forEach((line, idx) => {
                    for (const r of rules) {
                        const match = line.match(r.regex);
                        if (match && pool.length < 8) {
                            const item = r.make(match, line, idx + 1);
                            if (!pool.some(p => p.target === item.target)) pool.push(item);
                        }
                    }
                });
            }
            if (pool.length < 3) {
                const paras = rawText.split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 35);
                paras.slice(0, 4).forEach((p, idx) => {
                    const terms = p.replace(/[^а-яА-Яa-zA-Z0-9-]/g, ' ').split(/\s+/).filter(w => w.length >= 7);
                    const term = terms[1] || terms[0] || 'тезис';
                    pool.push({ target: `Термин «${term}» — абзац ${idx + 1}`, snippet: p.slice(0, 130) + (p.length > 130 ? '…' : ''), question: `Объясните своими словами, что означает «${term}» в абзаце ${idx + 1}, и приведите 1 пример.`, expectedAnswer: `Автор должен своими словами раскрыть смысл термина и привести конкретный пример.`, keywords: [term.toLowerCase().slice(0, 5), 'пример', 'означает', 'потому', 'практик', 'работает'] });
                });
            }
            if (rotation > 0 && pool.length > 3) {
                const shift = rotation % pool.length;
                return pool.slice(shift).concat(pool.slice(0, shift)).slice(0, 4);
            }
            return pool.slice(0, 4);
        }

        function rotateDefenseQuestions() {
            state.defenseRotation += 1;
            if (!state.lastReport) return;
            const info = detectContentType(state.lastAnalyzedText);
            state.lastReport.defenseQuestions = generateDefenseQuestions(state.lastAnalyzedText, info.isCode, state.defenseRotation);
            renderDefenseQuestions(state.lastReport.defenseQuestions);
            showToast('Сгенерирован новый набор вопросов для проверки автора', 'info');
        }

        function checkAuthorAnswer(idx) {
            const q = state.lastReport?.defenseQuestions?.[idx];
            if (!q) return;
            const val = (document.getElementById(`defense-input-${idx}`)?.value || '').trim().toLowerCase();
            const box = document.getElementById(`defense-feedback-${idx}`);
            if (val.length < 6) return showToast('Введите ответ автора (минимум 6 символов).', 'warning');

            const matched = (q.keywords || []).filter(k => val.includes(k.toLowerCase()));
            const redFlag = /(не знаю|хз|чатгпт|chatgpt|скопировал|не помню|просто так)/i.test(val);
            box.classList.remove('hidden');
            if (redFlag || (matched.length === 0 && val.length < 35)) {
                box.className = 'mt-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-800 dark:text-rose-200';
                box.innerHTML = `<strong>⚠️ Похоже на копипаст:</strong> В ответе не раскрыта техническая суть конструкции. Эталон: <em>${escapeHtml(q.expectedAnswer)}</em>`;
            } else if (matched.length >= 2 || val.length >= 60) {
                box.className = 'mt-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200';
                box.innerHTML = `<strong>✅ Автор понимает код:</strong> Названы ключевые концепции (${matched.length ? matched.join(', ') : 'точное техническое объяснение'}).`;
            } else {
                box.className = 'mt-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200';
                box.innerHTML = `<strong>⚡ Частичное понимание:</strong> Ответ в верном направлении, уточните детали работы граничных случаев.`;
            }
        }

        function toggleSpoiler(idx) {
            const el = document.getElementById(`defense-spoiler-${idx}`);
            if (el) el.classList.toggle('hidden');
        }

        function maskSensitiveData(text) {
            let maskedCount = 0;
            const clean = text
                .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, () => { maskedCount++; return '[EMAIL_MASKED]'; })
                .replace(/\b(?:\d{4}[\s-]?){3}\d{4}\b/g, () => { maskedCount++; return '[CARD_MASKED]'; })
                .replace(/(?:\+?\d[\d\s\-()]{9,15}\d)/g, m => { const d = m.replace(/\D/g, ''); if (d.length >= 10 && d.length <= 12) { maskedCount++; return '[PHONE_MASKED]'; } return m; })
                .replace(/\b\d{12}\b/g, () => { maskedCount++; return '[IIN_MASKED]'; });
            return { text: clean, maskedCount };
        }

        function extractValidJsonObject(rawStr) {
            const cleaned = String(rawStr || '')
                .replace(/^```(?:json)?\s*/i, '')
                .replace(/\s*```$/i, '')
                .trim();

            try { return JSON.parse(cleaned); } catch (_) {}

            const start = cleaned.indexOf('{');
            const end = cleaned.lastIndexOf('}');
            if (start !== -1 && end > start) {
                const candidate = cleaned.slice(start, end + 1);
                try { return JSON.parse(candidate); } catch (_) {}
                try { return JSON.parse(candidate.replace(/,\s*([}\]])/g, '$1')); } catch (_) {}
            }

            // Аварийное извлечение ключевых полей при обрыве хвоста JSON
            const probMatch = cleaned.match(/"aiProbability"\s*:\s*(\d+)/);
            if (probMatch) {
                const salvaged = { aiProbability: Number(probMatch[1]) };
                const typeMatch = cleaned.match(/"contentType"\s*:\s*"([^"]+)"/);
                const titleMatch = cleaned.match(/"verdictTitle"\s*:\s*"([^"]+)"/);
                const sumMatch = cleaned.match(/"verdictSummary"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                const xaiMatch = cleaned.match(/"xaiFactors"\s*:\s*(\[[\s\S]*?\])/);
                if (typeMatch) salvaged.contentType = typeMatch[1];
                if (titleMatch) salvaged.verdictTitle = titleMatch[1];
                if (sumMatch) salvaged.verdictSummary = sumMatch[1].replace(/\\"/g, '"').replace(/\\n/g, ' ');
                if (xaiMatch) {
                    try { salvaged.xaiFactors = JSON.parse(xaiMatch[1].replace(/,\s*([}\]])/g, '$1')); } catch (_) {}
                }
                return salvaged;
            }
            throw new Error('Модель вернула поврежденный JSON');
        }

        const ANALYSIS_CACHE_KEY = 'veriscan_cloud_cache_v3';
        const memoryAnalysisCache = new Map();

        function hashStringStable(str) {
            let h1 = 0xdeadbeef ^ str.length;
            let h2 = 0x41c6ce57 ^ str.length;
            for (let i = 0; i < str.length; i++) {
                const ch = str.charCodeAt(i);
                h1 = Math.imul(h1 ^ ch, 2654435761);
                h2 = Math.imul(h2 ^ ch, 1597334677);
            }
            h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
            h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
            return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
        }

        function buildAnalysisCacheKey(rawText, mode) {
            const normText = String(rawText || '').replace(/\r\n/g, '\n').trim();
            const modelTag = mode === 'custom' ? (state.config.model || 'custom') : 'smooth-service-v63';
            const uid = (typeof currentUser !== 'undefined' && currentUser?.id) ? currentUser.id : 'guest';
            return `${uid}|${mode}|${modelTag}|${hashStringStable(normText)}|${normText.length}`;
        }

        function readCachedAnalysis(cacheKey) {
            if (memoryAnalysisCache.has(cacheKey)) {
                return memoryAnalysisCache.get(cacheKey);
            }
            try {
                const store = JSON.parse(localStorage.getItem(ANALYSIS_CACHE_KEY) || '{}');
                if (store && store[cacheKey] && store[cacheKey].report) {
                    memoryAnalysisCache.set(cacheKey, store[cacheKey]);
                    return store[cacheKey];
                }
            } catch (_) {}
            return null;
        }

        function writeCachedAnalysis(cacheKey, entry) {
            memoryAnalysisCache.set(cacheKey, entry);
            try {
                const store = JSON.parse(localStorage.getItem(ANALYSIS_CACHE_KEY) || '{}');
                store[cacheKey] = { ...entry, ts: Date.now() };
                const keys = Object.keys(store);
                if (keys.length > 30) {
                    keys.sort((a, b) => (store[a].ts || 0) - (store[b].ts || 0));
                    for (const oldKey of keys.slice(0, keys.length - 30)) {
                        delete store[oldKey];
                    }
                }
                localStorage.setItem(ANALYSIS_CACHE_KEY, JSON.stringify(store));
            } catch (_) {}
        }

        async function runAnalysis() {
            const rawText = document.getElementById('source-input').value;
            if (!rawText || rawText.trim().length < 12) return showToast('Введите текст или программный код (минимум 12 символов).', 'warning');

            state.lastAnalyzedText = rawText;
            state.segmentFilter = 'all';
            const loading = document.getElementById('loading-panel');
            const results = document.getElementById('results-section');
            const bar = document.getElementById('loading-progress');

            loading.classList.remove('hidden');
            results.classList.add('hidden');
            bar.style.width = '30%';

            let report = null, engineLabel = 'VeriScan Core v5 (Офлайн)', usedCloud = false, piiMaskedCount = 0;
            let effectiveMode = state.config.mode;

            // Проверяем кэш для облачных режимов: одинаковый текст всегда дает тот же % и не тратит кредит повторно
            if (effectiveMode === 'cloud_free' || (effectiveMode === 'custom' && state.config.apiKey && state.config.endpoint)) {
                const cacheKey = buildAnalysisCacheKey(rawText, effectiveMode);
                const cached = readCachedAnalysis(cacheKey);
                if (cached && cached.report) {
                    report = JSON.parse(JSON.stringify(cached.report));
                    usedCloud = true;
                    piiMaskedCount = cached.piiMaskedCount || 0;
                    engineLabel = effectiveMode === 'cloud_free'
                        ? 'Cloud Auto ИИ (из кэша • 0 кред.)'
                        : `API: ${state.config.model} (из кэша)`;
                    state.lastReport = report;
                    const libItem = state.library.find(x => x.id === state.currentDocId);
                    if (libItem) { libItem.lastScore = report.aiProbability; libItem.content = rawText; persistLibrary(); renderLibrary(); }
                    loading.classList.add('hidden');
                    results.classList.remove('hidden');
                    renderResults(report, engineLabel, usedCloud, piiMaskedCount);
                    return;
                }
            }

            // Проверяем сессию и баланс ДО запроса (списываем только после успешного ответа)
            if (effectiveMode === 'cloud_free') {
                if (sb && !currentUser) {
                    try {
                        const { data: { session } } = await sb.auth.getSession();
                        currentUser = session?.user || null;
                    } catch (_) {}
                }
                if (!sb || !currentUser) {
                    showToast('Облачный ИИ стоит 1 кредит. Войдите в аккаунт (+10 кред.), пока используем бесплатный Core v5.', 'warning');
                    effectiveMode = 'local';
                } else {
                    if (!currentProfile || typeof currentProfile.credits !== 'number') {
                        await loadUserProfile();
                    }
                    if (currentProfile && typeof currentProfile.credits === 'number' && currentProfile.credits < 1) {
                        showToast('Недостаточно кредитов для Cloud Auto (нужен 1 кред.). Переключаемся на бесплатный Core v5.', 'warning');
                        effectiveMode = 'local';
                    }
                }
            }

            if (effectiveMode === 'cloud_free' || (effectiveMode === 'custom' && state.config.apiKey && state.config.endpoint)) {
                try {
                    let payloadText = rawText;
                    if (state.config.maskPii) { const res = maskSensitiveData(rawText); payloadText = res.text; piiMaskedCount = res.maskedCount; }
                    document.getElementById('loading-title').textContent = effectiveMode === 'cloud_free' ? 'Подключение к облачному ИИ (Cloud Auto)...' : `Запрос к вашему API (${state.config.model})...`;
                    bar.style.width = '65%';

                    const llmJson = await fetchCloudAnalysis(payloadText, effectiveMode);
                    report = reconcileExternalReport(llmJson, rawText);
                    usedCloud = true;

                    // Для Cloud Auto кредит списывается строго на сервере внутри smooth-service;
                    // здесь только синхронизируем отображение баланса, если сервер не вернул его в метаданных
                    if (effectiveMode === 'cloud_free') {
                        if (typeof llmJson?._serverCredits === 'number') {
                            if (!currentProfile) currentProfile = { user_id: currentUser.id };
                            currentProfile.credits = llmJson._serverCredits;
                            updateCreditsUI();
                        } else {
                            await loadUserProfile();
                        }
                    }

                    const cacheKey = buildAnalysisCacheKey(rawText, effectiveMode);
                    writeCachedAnalysis(cacheKey, { report, piiMaskedCount });

                    engineLabel = effectiveMode === 'cloud_free' ? 'Cloud Auto ИИ (-1 кред.)' : `API: ${state.config.model}`;
                } catch (err) {
                    console.error('Cloud AI error:', err);
                    const reason = err.name === 'AbortError' ? 'таймаут 45 сек' : err.message;
                    showToast(`Облачный API недоступен (${reason}). Кредит не списан — сработал VeriScan Core v5.`, 'warning');
                    report = analyzeLocally(rawText);
                    engineLabel = 'VeriScan Core v5 (Авто-фолбэк)';
                }
            } else {
                document.getElementById('loading-title').textContent = 'Стилометрический анализ VeriScan Core v5...';
                await new Promise(r => setTimeout(r, 220));
                bar.style.width = '90%';
                report = analyzeLocally(rawText);
            }

            state.lastReport = report;
            const libItem = state.library.find(x => x.id === state.currentDocId);
            if (libItem) { libItem.lastScore = report.aiProbability; libItem.content = rawText; persistLibrary(); renderLibrary(); }
            loading.classList.add('hidden');
            results.classList.remove('hidden');
            renderResults(report, engineLabel, usedCloud, piiMaskedCount);
        }

        async function fetchCloudAnalysis(textToSend, mode) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 45000);

            try {
                // Режим Cloud Auto (1 кред.) — запрос через скрытый прокси Supabase Edge Function (smooth-service)
                if (mode === 'cloud_free') {
                    if (!sb) throw new Error('Supabase не подключен');
                    const { data: { session } } = await sb.auth.getSession();
                    if (!session?.access_token) throw new Error('Войдите в аккаунт для Cloud Auto');

                    const baseSbUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
                    const resp = await fetch(`${baseSbUrl}/functions/v1/smooth-service`, {
                        method: 'POST',
                        signal: controller.signal,
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': SUPABASE_ANON_KEY,
                            'Authorization': `Bearer ${session.access_token}`
                        },
                        body: JSON.stringify({
                            text: textToSend.slice(0, 6000)
                        })
                    });

                    if (!resp.ok) {
                        const errBody = await resp.text().catch(() => '');
                        throw new Error(`HTTP ${resp.status}${errBody ? ': ' + errBody.slice(0, 110) : ''}`);
                    }

                    const rawText = await resp.text();
                    let content = rawText;
                    let serverCredits = null;
                    try {
                        const parsedResp = JSON.parse(rawText);
                        if (typeof parsedResp?._veriscan?.credits === 'number') {
                            serverCredits = parsedResp._veriscan.credits;
                        }
                        if (parsedResp?.choices?.[0]?.message?.content) {
                            content = parsedResp.choices[0].message.content;
                        } else if (typeof parsedResp?.aiProbability === 'number') {
                            if (serverCredits !== null) parsedResp._serverCredits = serverCredits;
                            return parsedResp;
                        }
                    } catch (_) {}

                    const extracted = extractValidJsonObject(content);
                    if (serverCredits !== null) extracted._serverCredits = serverCredits;
                    return extracted;
                }

                // Режим «Свой API-ключ» (0 кред.) — легкий stateless-прокси через Edge Function
                // Сервер подставляет защищенный SYSTEM_PROMPT; ключ пользователя не сохраняется в БД.
                const baseSbUrl = SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
                let authBearer = '';
                if (sb) {
                    try {
                        const { data: { session } } = await sb.auth.getSession();
                        authBearer = session?.access_token || '';
                    } catch (_) {}
                }

                const byokHeaders = {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_ANON_KEY
                };
                if (authBearer) {
                    byokHeaders['Authorization'] = `Bearer ${authBearer}`;
                }

                const resp = await fetch(`${baseSbUrl}/functions/v1/smooth-service`, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: byokHeaders,
                    body: JSON.stringify({
                        action: 'custom_byok',
                        text: textToSend.slice(0, 6000),
                        customEndpoint: state.config.endpoint.trim(),
                        customModel: state.config.model.trim() || 'gpt-4o-mini',
                        customApiKey: state.config.apiKey.trim()
                    })
                });

                if (!resp.ok) {
                    const errBody = await resp.text().catch(() => '');
                    throw new Error(`HTTP ${resp.status}${errBody ? ': ' + errBody.slice(0, 110) : ''}`);
                }

                const rawText = await resp.text();
                let content = rawText;
                try {
                    const parsedResp = JSON.parse(rawText);
                    if (parsedResp?.choices?.[0]?.message?.content) {
                        content = parsedResp.choices[0].message.content;
                    } else if (typeof parsedResp?.aiProbability === 'number') {
                        return parsedResp;
                    }
                } catch (_) {}

                return extractValidJsonObject(content);
            } finally {
                clearTimeout(timeoutId);
            }
        }

        function renderResults(report, engineLabel, usedCloud, piiMaskedCount) {
            document.getElementById('result-engine-badge').textContent = engineLabel;
            document.getElementById('result-meta-line').textContent = `Документ: ${state.currentDocName} • Сегментов: ${report.segments.length}`;
            document.getElementById('privacy-status-pill').innerHTML = usedCloud
                ? `<i data-lucide="cloud" class="w-3.5 h-3.5"></i> Облачный ИИ${piiMaskedCount > 0 ? ` • Скрыто ПДн: ${piiMaskedCount}` : ''}`
                : `<i data-lucide="shield" class="w-3.5 h-3.5"></i> Локальный анализ`;

            const score = report.aiProbability;
            const arc = document.getElementById('score-gauge-arc');
            arc.style.strokeDashoffset = 314.16 - (score / 100) * 314.16;
            const vPill = document.getElementById('verdict-pill');
            if (score >= 65) {
                arc.setAttribute('stroke', '#E11D48');
                vPill.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
            } else if (score >= 36) {
                arc.setAttribute('stroke', '#D97706');
                vPill.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
            } else {
                arc.setAttribute('stroke', '#059669');
                vPill.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
            }

            document.getElementById('score-number').textContent = `${score}%`;
            vPill.textContent = report.verdictTitle;
            document.getElementById('detected-kind-pill').textContent = report.contentType;
            document.getElementById('verdict-description').textContent = report.verdictSummary;

            document.getElementById('xai-factors-container').innerHTML = report.xaiFactors.map(f => {
                const color = f.score >= 65 ? 'bg-rose-600' : (f.score >= 36 ? 'bg-amber-500' : 'bg-emerald-600');
                return `<div class="space-y-1"><div class="flex items-center justify-between text-xs"><span class="text-slate-600 dark:text-zinc-300 font-medium">${escapeHtml(f.label)}</span><span class="font-mono font-bold text-slate-800 dark:text-zinc-100">${f.score}%</span></div><div class="w-full h-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden"><div class="${color} h-full rounded-full transition-all duration-700" style="width: ${f.score}%"></div></div></div>`;
            }).join('');

            const d = report.distribution;
            document.getElementById('dist-ai-label').textContent = `${d.ai}%`;
            document.getElementById('dist-mixed-label').textContent = `${d.mixed}%`;
            document.getElementById('dist-human-label').textContent = `${d.human}%`;
            document.getElementById('dist-ai-bar').style.width = `${d.ai}%`;
            document.getElementById('dist-mixed-bar').style.width = `${d.mixed}%`;
            document.getElementById('dist-human-bar').style.width = `${d.human}%`;

            const fmt = report.formatting;
            document.getElementById('sterility-badge').textContent = `Стерильность: ${fmt.sterilityScore}%`;
            document.getElementById('formatting-summary-box').innerHTML = `<strong>Вывод:</strong> ${escapeHtml(fmt.summary)}`;
            document.getElementById('formatting-metrics-list').innerHTML = fmt.metrics.map(m => {
                const stCls = m.status === 'ai' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' : m.status === 'mixed' ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
                const stText = m.status === 'ai' ? 'ИИ' : (m.status === 'mixed' ? 'Смеш.' : 'Норма');
                return `<div class="p-3 rounded-xl bg-slate-50/80 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border space-y-1"><div class="flex items-start justify-between gap-1.5"><span class="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">${escapeHtml(m.label)}</span><span class="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${stCls}">${stText}</span></div><div class="text-xs font-mono font-bold text-slate-900 dark:text-zinc-50 break-words">${escapeHtml(m.value)}</div><p class="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug">${escapeHtml(m.detail)}</p></div>`;
            }).join('');

            const cf = report.commentForensics;
            document.getElementById('markers-count-pill').textContent = `Маркеров: ${report.lexicalMarkers.length}`;
            document.getElementById('forensics-3part-container').innerHTML = `
                <div class="p-3 rounded-xl bg-slate-50/80 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border"><div class="text-[11px] font-bold text-slate-800 dark:text-zinc-100 mb-1">Анализ комментариев</div><p class="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">${escapeHtml(cf.placement)}</p></div>
                <div class="p-3 rounded-xl bg-slate-50/80 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border"><div class="text-[11px] font-bold text-slate-800 dark:text-zinc-100 mb-1.5">Предлоги и речевые связки</div><div class="flex flex-wrap gap-1.5">${(cf.prepositions || []).map(p => `<span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-obsidian-card border border-[#E2E8F0] dark:border-obsidian-border text-slate-700 dark:text-zinc-200">${escapeHtml(p)}</span>`).join('')}</div></div>
                <div class="p-3 rounded-xl bg-slate-50/80 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border"><div class="text-[11px] font-bold text-slate-800 dark:text-zinc-100 mb-1.5">Паттерны кода / Заметки автора</div><div class="flex flex-wrap gap-1.5">${(cf.verbsAndPatterns || []).map(v => `<span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-obsidian-card border border-[#E2E8F0] dark:border-obsidian-border text-slate-700 dark:text-zinc-200">${escapeHtml(v)}</span>`).join('')}</div></div>
            `;

            document.getElementById('lexical-tags-container').innerHTML = report.lexicalMarkers.length
                ? report.lexicalMarkers.map(m => `<span title="${escapeHtml(m.category)}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold ${m.kind === 'ai' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'}">${escapeHtml(m.text)}</span>`).join('')
                : `<span class="text-xs text-slate-400">Явных шаблонных маркеров не выделено.</span>`;

            renderDefenseQuestions(report.defenseQuestions);

            const isCodeMode = (report.contentType || '').includes('код');
            document.getElementById('reverse-qa-container').innerHTML = report.reverseQA.map((qa, idx) => `
                <div class="rounded-xl border border-[#E2E8F0] dark:border-obsidian-border overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                    <div class="lg:col-span-5 p-4 bg-indigo-50/40 dark:bg-indigo-500/5 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-obsidian-border space-y-1.5">
                        <div class="flex items-center justify-between"><span class="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Промпт #${idx + 1}</span><span class="text-[11px] font-mono font-semibold text-slate-500 dark:text-zinc-400">${escapeHtml(qa.confidence || '88%')}</span></div>
                        <p class="text-xs sm:text-sm font-medium text-slate-800 dark:text-zinc-100 leading-relaxed">«${escapeHtml(qa.prompt)}»</p>
                    </div>
                    <div class="lg:col-span-7 p-4 bg-white dark:bg-obsidian-card space-y-1.5">
                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Фрагмент из документа:</span>
                        <div class="p-3 rounded-lg bg-slate-50 dark:bg-obsidian-bg border border-[#E2E8F0] dark:border-obsidian-border text-xs text-slate-700 dark:text-zinc-300 ${isCodeMode ? 'font-mono whitespace-pre-wrap overflow-x-auto' : 'leading-relaxed'}">${escapeHtml(qa.excerpt)}</div>
                    </div>
                </div>
            `).join('');

            renderHighlightedSegments();
            lucide.createIcons();
        }

        function renderDefenseQuestions(questions) {
            document.getElementById('author-defense-container').innerHTML = (questions || []).map((q, idx) => `
                <div class="p-4 rounded-xl bg-slate-50/80 dark:bg-obsidian-panel border border-[#E2E8F0] dark:border-obsidian-border space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30">Вопрос #${idx + 1}: ${escapeHtml(q.target)}</span>
                        <button onclick="toggleSpoiler(${idx})" class="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"><i data-lucide="eye" class="w-3.5 h-3.5"></i> Показать эталонный ответ</button>
                    </div>
                    <div class="p-2.5 rounded-lg bg-slate-900 dark:bg-obsidian-bg text-emerald-300 font-mono text-xs overflow-x-auto border border-zinc-800">${escapeHtml(q.snippet)}</div>
                    <p class="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 leading-relaxed">${escapeHtml(q.question)}</p>
                    <div id="defense-spoiler-${idx}" class="hidden p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed"><strong>Эталонный ответ:</strong> ${escapeHtml(q.expectedAnswer)}</div>
                    <div class="flex flex-col sm:flex-row gap-2">
                        <input id="defense-input-${idx}" type="text" placeholder="Введите ответ автора для проверки понимания..." class="flex-1 px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-obsidian-border bg-white dark:bg-obsidian-bg text-xs text-slate-800 dark:text-zinc-100 outline-none focus:border-indigo-500">
                        <button onclick="checkAuthorAnswer(${idx})" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 transition">Проверить ответ</button>
                    </div>
                    <div id="defense-feedback-${idx}" class="hidden"></div>
                </div>
            `).join('');
            lucide.createIcons();
        }

        function filterSegments(filter) {
            state.segmentFilter = filter;
            document.querySelectorAll('.seg-filter-btn').forEach(btn => {
                const isSelected = btn.getAttribute('data-filter') === filter;
                btn.classList.toggle('ring-2', isSelected);
                btn.classList.toggle('ring-indigo-500', isSelected);
                btn.classList.toggle('ring-offset-1', isSelected);
            });
            renderHighlightedSegments();
        }

        function toggleSegmentDetail(idx) {
            const el = document.getElementById(`seg-detail-${idx}`);
            if (el) el.classList.toggle('hidden');
        }

        function renderHighlightedSegments() {
            if (!state.lastReport) return;
            const isCodeMode = (state.lastReport.contentType || '').includes('код');
            const filtered = state.lastReport.segments.filter(s => state.segmentFilter === 'all' || s.status === state.segmentFilter);
            const container = document.getElementById('highlighted-segments-container');
            if (!filtered.length) {
                container.innerHTML = `<div class="p-6 text-center text-xs text-slate-400 dark:text-zinc-500">Нет фрагментов для выбранного фильтра.</div>`;
                return;
            }
            let runningLine = 1;
            container.innerHTML = filtered.map((seg, i) => {
                const segLines = seg.text.split(/\r\n|\r|\n/);
                const startLine = runningLine, endLine = runningLine + segLines.length - 1;
                runningLine = endLine + 2;
                let boxCls = 'bg-emerald-50/75 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 border-l-emerald-600';
                let pillCls = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
                let label = 'Написал человек';
                if (seg.status === 'ai') {
                    boxCls = 'bg-rose-50/80 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 border-l-rose-600';
                    pillCls = 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300';
                    label = 'Высокая вероятность ИИ';
                } else if (seg.status === 'mixed') {
                    boxCls = 'bg-amber-50/80 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 border-l-amber-500';
                    pillCls = 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300';
                    label = 'Смешанный стиль';
                }
                const numberedContent = isCodeMode
                    ? segLines.map((ln, lIdx) => `<div class="flex gap-3"><span class="select-none text-slate-400 dark:text-zinc-500 w-7 text-right shrink-0">${startLine + lIdx}</span><span class="flex-1 whitespace-pre-wrap break-words">${escapeHtml(ln) || ' '}</span></div>`).join('')
                    : `<div class="whitespace-pre-line">${escapeHtml(seg.text)}</div>`;
                return `<div onclick="toggleSegmentDetail(${i})" title="Причина: ${escapeHtml(seg.reason)}" class="cursor-pointer p-4 rounded-xl border border-l-4 ${boxCls} space-y-2 transition hover:shadow-xs"><div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/5 dark:border-white/5"><div class="flex items-center gap-2"><span class="text-[11px] font-mono text-slate-500 dark:text-zinc-400">${isCodeMode ? `Строки ${startLine}–${endLine}` : `Блок #${i + 1}`}</span><span class="text-[11px] font-bold px-2 py-0.5 rounded-md ${pillCls}">${label} • ${seg.score}%</span></div><span class="text-xs text-slate-600 dark:text-zinc-300">${escapeHtml(seg.reason)}</span></div><div class="text-xs sm:text-[13px] text-slate-900 dark:text-zinc-100 leading-relaxed ${isCodeMode ? 'font-mono overflow-x-auto' : ''}">${numberedContent}</div><div id="seg-detail-${i}" class="hidden pt-2 border-t border-black/5 dark:border-white/5 text-[11px] text-slate-600 dark:text-zinc-400"><strong>Детальный разбор оценки:</strong> Вероятность генерации ИИ — <strong>${seg.score}%</strong> (${label.toLowerCase()}). Технические основания: ${escapeHtml(seg.reason)}.</div></div>`;
            }).join('');
        }

        function openShareModal() {
            document.getElementById('share-modal').classList.remove('hidden');
            document.getElementById('share-https-notice').classList.toggle('hidden', window.isSecureContext && window.location.protocol === 'https:');
            setShareUrlMode(state.shareUrlMode);
            lucide.createIcons();
        }
        function closeShareModal() { document.getElementById('share-modal').classList.add('hidden'); }
        function utf8ToBase64(str) {
            const bytes = new TextEncoder().encode(str); let bin = '';
            bytes.forEach(b => bin += String.fromCharCode(b));
            return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        }
        function base64ToUtf8(b64) {
            const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return new TextDecoder().decode(bytes);
        }
        function getBaseSiteUrl() { return window.location.protocol.startsWith('http') ? `${window.location.origin}${window.location.pathname}` : 'https://veriscandemo.alwaysdata.net/'; }
        function buildCurrentShareUrl(mode) {
            const base = getBaseSiteUrl();
            if (mode === 'site') return base;
            const text = (document.getElementById('source-input').value || '').slice(0, 2600);
            if (!text.trim()) return base;
            return `${base}#share=${utf8ToBase64(JSON.stringify({ n: state.currentDocName, c: text, s: state.lastReport ? state.lastReport.aiProbability : null }))}`;
        }
        function setShareUrlMode(mode) {
            state.shareUrlMode = mode;
            const activeCls = 'px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-obsidian-card text-slate-900 dark:text-zinc-100 shadow-2xs transition';
            const idleCls = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-600 dark:text-zinc-400 transition';
            document.getElementById('share-mode-site').className = mode === 'site' ? activeCls : idleCls;
            document.getElementById('share-mode-analysis').className = mode === 'analysis' ? activeCls : idleCls;
            const url = buildCurrentShareUrl(mode);
            document.getElementById('share-url-input').value = url;
            renderQRCode(url);
        }
        function renderQRCode(url) {
            const box = document.getElementById('qrcode-box');
            box.innerHTML = '';
            const qrTarget = url.length > 900 ? getBaseSiteUrl() : url;
            if (window.QRCode) {
                try { new window.QRCode(box, { text: qrTarget, width: 144, height: 144, colorDark: '#0F172A', colorLight: '#FFFFFF', correctLevel: window.QRCode.CorrectLevel.L }); }
                catch (e) { box.innerHTML = `<span class="text-[11px] text-slate-400">QR доступен по HTTPS</span>`; }
            }
        }
        async function nativeShareLink() {
            const url = buildCurrentShareUrl(state.shareUrlMode);
            const scoreText = state.lastReport ? ` (${state.lastReport.aiProbability}% ИИ — ${state.lastReport.verdictTitle})` : '';
            if (navigator.share) {
                try { await navigator.share({ title: `VeriScan AI v5.0 — ${state.currentDocName}`, text: `Результат проверки «${state.currentDocName}» в VeriScan AI${scoreText}`, url }); showToast('Отправлено через системное меню / AirDrop', 'success'); return; }
                catch (err) { if (err.name === 'AbortError') return; }
            }
            await reliableCopy(url);
            showToast('Ссылка скопирована в буфер обмена!', 'info');
        }
        function generatePlainTextReport() {
            const r = state.lastReport;
            if (!r) return 'VeriScan AI v5.0 — Отчет еще не сформирован.';
            return ['VERISCAN AI v5.0 — ОТЧЕТ', `Документ: ${state.currentDocName}`, `Тип: ${r.contentType}`, `Вероятность ИИ: ${r.aiProbability}% (${r.verdictTitle})`, `Обоснование: ${r.verdictSummary}`, '', '--- ВОПРОСЫ ДЛЯ ДОПРОСА АВТОРА ---', ...(r.defenseQuestions || []).map((q, i) => `${i + 1}. [${q.target}] ${q.question}\n   Эталон: ${q.expectedAnswer}`)].join('\n');
        }
        async function nativeShareReportFile() {
            const text = generatePlainTextReport();
            const fileName = `VeriScan_Report_${state.currentDocName.replace(/[^a-zA-Z0-9а-яА-Я_-]/g, '_')}.txt`;
            try {
                const file = new File([text], fileName, { type: 'text/plain;charset=utf-8' });
                if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: `Отчет VeriScan AI — ${state.currentDocName}` });
                    showToast('Файл отчета отправлен!', 'success'); return;
                }
            } catch (err) { if (err.name === 'AbortError') return; }
            downloadTextReport();
        }
        function downloadTextReport() {
            const blob = new Blob([generatePlainTextReport()], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob); const a = document.createElement('a');
            a.href = url; a.download = `VeriScan_Report_${Date.now()}.txt`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
            showToast('Отчет сохранен в формате .txt', 'success');
        }
        async function copyShareUrl() {
            const ok = await reliableCopy(document.getElementById('share-url-input').value);
            showToast(ok ? 'Ссылка скопирована!' : 'Скопируйте ссылку вручную.', ok ? 'success' : 'warning');
        }
        async function copyJsonReport() {
            if (!state.lastReport) return;
            const ok = await reliableCopy(JSON.stringify(state.lastReport, null, 2));
            showToast(ok ? 'JSON-отчет скопирован' : 'Ошибка копирования', ok ? 'success' : 'warning');
        }
        async function reliableCopy(text) {
            if (navigator.clipboard && window.isSecureContext) { try { await navigator.clipboard.writeText(text); return true; } catch (e) {} }
            try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-9999px'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
        }
        function tryRestoreFromShareHash() {
            if (!window.location.hash || !window.location.hash.startsWith('#share=')) return false;
            try {
                const decoded = JSON.parse(base64ToUtf8(window.location.hash.slice('#share='.length)));
                if (decoded && decoded.c) {
                    state.currentDocId = 'shared_' + Date.now();
                    state.currentDocName = decoded.n || 'Общий_документ.txt';
                    document.getElementById('source-input').value = decoded.c;
                    document.getElementById('current-doc-name').textContent = state.currentDocName;
                    handleEditorInput(); runAnalysis(); return true;
                }
            } catch (e) {}
            return false;
        }
        function exportLibraryJson() {
            const blob = new Blob([JSON.stringify(state.library, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob); const a = document.createElement('a');
            a.href = url; a.download = 'veriscan_mediateka.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
            showToast('Медиатека экспортирована в JSON', 'success');
        }
        function importLibraryJson(e) {
            const file = e.target.files?.[0]; if (!file) return;
            if (!sb || !currentUser) {
                e.target.value = '';
                showToast('Войдите в аккаунт для импорта в личную Медиатеку', 'warning');
                return;
            }
            const reader = new FileReader();
            reader.onload = ev => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (Array.isArray(data)) {
                        state.library = data.slice(0, 25);
                        persistLibrary();
                        renderLibrary();
                        closeShareModal();
                        showToast(`Импортировано в ваш аккаунт: ${state.library.length}`, 'success');
                    }
                } catch (err) { showToast('Неверный формат JSON', 'warning'); }
            };
            reader.readAsText(file); e.target.value = '';
        }

        function openSettingsModal() {
            document.querySelectorAll('input[name="ai-mode"]').forEach(r => { r.checked = r.value === state.config.mode; });
            document.getElementById('cfg-provider').value = state.config.provider;
            document.getElementById('cfg-model').value = state.config.model;
            document.getElementById('cfg-endpoint').value = state.config.endpoint;
            document.getElementById('cfg-apikey').value = state.config.apiKey;
            document.getElementById('cfg-mask-pii').checked = state.config.maskPii;
            document.getElementById('test-conn-status').textContent = '';
            onAiModeRadioChange();
            document.getElementById('settings-modal').classList.remove('hidden');
            lucide.createIcons();
        }

        function closeSettingsModal() {
            document.getElementById('settings-modal').classList.add('hidden');
        }

        function onAiModeRadioChange() {
            const selected = document.querySelector('input[name="ai-mode"]:checked')?.value || 'local';
            document.getElementById('custom-api-fields').classList.toggle('hidden', selected !== 'custom');
        }

        function applyProviderPreset() {
            const p = document.getElementById('cfg-provider').value;
            if (PROVIDER_PRESETS[p] && p !== 'custom') {
                document.getElementById('cfg-endpoint').value = PROVIDER_PRESETS[p].endpoint;
                document.getElementById('cfg-model').value = PROVIDER_PRESETS[p].model;
            }
        }

        function toggleKeyVisibility() {
            const el = document.getElementById('cfg-apikey');
            el.type = el.type === 'password' ? 'text' : 'password';
        }

        async function testCustomApiConnection() {
            const endpoint = document.getElementById('cfg-endpoint').value.trim();
            const model = document.getElementById('cfg-model').value.trim();
            const apiKey = document.getElementById('cfg-apikey').value.trim();
            const statusEl = document.getElementById('test-conn-status');
            if (!endpoint || !apiKey) { statusEl.textContent = 'Укажите Endpoint URL и API-ключ.'; statusEl.className = 'text-xs text-rose-600'; return; }
            statusEl.textContent = 'Проверка...'; statusEl.className = 'text-xs text-slate-500';
            try {
                const resp = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` }, body: JSON.stringify({ model: model || 'gpt-4o-mini', max_tokens: 10, messages: [{ role: 'user', content: 'Say OK' }] }) });
                if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
                statusEl.textContent = '✅ Соединение установлено!'; statusEl.className = 'text-xs font-semibold text-emerald-600';
            } catch (err) { statusEl.textContent = `❌ Ошибка: ${err.message}`; statusEl.className = 'text-xs font-semibold text-rose-600'; }
        }

        function saveSettings() {
            state.config.mode = document.querySelector('input[name="ai-mode"]:checked')?.value || 'local';
            state.config.provider = document.getElementById('cfg-provider').value;
            state.config.model = document.getElementById('cfg-model').value.trim();
            state.config.endpoint = document.getElementById('cfg-endpoint').value.trim();
            state.config.apiKey = document.getElementById('cfg-apikey').value.trim();
            state.config.maskPii = document.getElementById('cfg-mask-pii').checked;

            try {
                localStorage.setItem('veriscan_mode', state.config.mode);
                localStorage.setItem('veriscan_provider', state.config.provider);
                localStorage.setItem('veriscan_model', state.config.model);
                localStorage.setItem('veriscan_endpoint', state.config.endpoint);
                localStorage.setItem('veriscan_apikey', state.config.apiKey);
                localStorage.setItem('veriscan_mask_pii', String(state.config.maskPii));
            } catch (e) {}
            updateHeaderEngineBadge();
            closeSettingsModal();
            showToast('Настройки ИИ сохранены', 'success');
        }
        function updateHeaderEngineBadge() {
            const dot = document.getElementById('header-engine-dot');
            const label = document.getElementById('header-engine-label');
            if (state.config.mode === 'custom' && state.config.apiKey) { dot.className = 'w-2 h-2 rounded-full bg-indigo-500 shrink-0'; label.textContent = state.config.model || 'Свой API'; }
            else if (state.config.mode === 'cloud_free') { dot.className = 'w-2 h-2 rounded-full bg-amber-500 shrink-0'; label.textContent = 'Cloud Auto'; }
            else { dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0'; label.textContent = 'Core v5 (Офлайн)'; }
        }

        function formatBytes(bytes) {
            if (!bytes) return '0 B';
            const units = ['B', 'KB', 'MB'];
            const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
            return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
        }
        function escapeHtml(str) {
            if (str === null || str === undefined) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        }
        function showToast(msg, type = 'info') {
            const container = document.getElementById('toast-container');
            const el = document.createElement('div');
            const styles = {
                success: 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-emerald-500/40',
                warning: 'bg-amber-950 text-amber-50 border-amber-500/50',
                info: 'bg-slate-900 dark:bg-zinc-800 text-white border-zinc-700'
            };
            el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs font-medium flex items-center justify-between gap-3 ${styles[type] || styles.info}`;
            el.innerHTML = `<span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" class="opacity-60 hover:opacity-100">✕</button>`;
            container.appendChild(el);
            setTimeout(() => el.remove(), 4200);
        }

