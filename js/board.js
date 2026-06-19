import { KanbanStorage, THEME_KEY, PRESENCE_KEY, STORAGE_KEY } from './storage.js';
import { ToastManager } from './ui.js';
import { SupabaseService } from './supabase.js';

export class KanbanBoard {
    currentDraggedTaskId = null;
    currentDraggedFromColId = null;
    currentColForNewTask = null;
    currentTheme = 'light';

    constructor() {
        this.tabId = 'tab_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        this.loadTheme();
        this.data = KanbanStorage.loadData();
        this.userIdentity = null; 
        
        this.renderBoard();
        this.updateStorageMeter();
        this.setupModal();
        this.setupTaskDetailModal();
        this.setupThemeToggle();
        this.setupSearch();
        this.setupRealtimeSync();
        this.initSupabaseRealtime();
    }

    initSupabaseRealtime() {
        const sup = SupabaseService.getInstance();
        this.rtChannel = sup.initRealtime((type, payload) => {
            if (type === 'presence') {
                this.renderPresence(payload);
            } else if (type === 'update') {
                if (JSON.stringify(payload) !== JSON.stringify(this.data)) {
                    this.setData(payload);
                    ToastManager.showAlert('🚀 El tablero ha sido actualizado por un colaborador');
                }
            }
        });
    }

    setData(newData) {
        this.data = newData;
        this.renderBoard();
        this.updateStorageMeter();
    }

    async persist() {
        const authMode = localStorage.getItem('kanban_auth_mode');
        if (authMode === 'guest') {
            KanbanStorage.saveData(this.data);
        } else {
            const sup = SupabaseService.getInstance();
            if (sup.client) {
                await sup.saveBoard(this.data);
                await sup.broadcastUpdate(this.data);
            }
        }
    }

    loadTheme() {
        // Priorizamos 'light' como valor por defecto absoluto
        const savedTheme = KanbanStorage.getCookie(THEME_KEY) || localStorage.getItem(THEME_KEY) || 'light';
        this.currentTheme = savedTheme;
        
        if (this.currentTheme === 'light') {
            document.body.classList.add('light-mode');
        } else {
            document.body.classList.remove('light-mode');
        }
    }

    setupThemeToggle() {
        const btn = document.getElementById('themeToggleBtn');
        const sun = document.getElementById('themeIconSun');
        const moon = document.getElementById('themeIconMoon');

        if (sun && moon) {
            sun.style.display = this.currentTheme === 'light' ? 'block' : 'none';
            moon.style.display = this.currentTheme === 'light' ? 'none' : 'block';
        }

        if (btn) {
            btn.onclick = () => {
                const isLight = document.body.classList.toggle('light-mode');
                this.currentTheme = isLight ? 'light' : 'dark';
                KanbanStorage.setCookie(THEME_KEY, this.currentTheme);
                localStorage.setItem(THEME_KEY, this.currentTheme);
                if (sun && moon) {
                    sun.style.display = isLight ? 'block' : 'none';
                    moon.style.display = isLight ? 'none' : 'block';
                }
            };
        }
    }

    setupSearch() {
        const searchInput = document.getElementById('taskSearchInput');
        const filterPriority = document.getElementById('filterPriority');
        const filterTag = document.getElementById('filterTag');
        const toggleFiltersBtn = document.getElementById('toggleFiltersBtn');
        const filterPopover = document.getElementById('filterPopover');
        const clearFiltersBtn = document.getElementById('clearFilters');

        if (!searchInput) return;

        const applyFilters = () => {
            const term = searchInput.value.toLowerCase().trim();
            const prio = filterPriority?.value || 'all';
            const tagTerm = filterTag?.value.toLowerCase().trim();

            document.querySelectorAll('.task-card').forEach(taskEl => {
                const title = taskEl.querySelector('.task-title')?.textContent.toLowerCase() || '';
                const desc = taskEl.querySelector('.task-desc')?.textContent.toLowerCase() || '';
                const prioBadge = taskEl.querySelector('.priority-badge')?.textContent.trim() || '';
                const tags = Array.from(taskEl.querySelectorAll('.tag')).map(t => t.textContent.toLowerCase());

                const matchesText = title.includes(term) || desc.includes(term);
                const matchesPrio = prio === 'all' || prioBadge === prio;
                const matchesTag = !tagTerm || tags.some(t => t.includes(tagTerm));

                taskEl.style.display = (matchesText && matchesPrio && matchesTag) ? 'block' : 'none';
            });
        };

        searchInput.addEventListener('input', applyFilters);
        filterPriority?.addEventListener('change', applyFilters);
        filterTag?.addEventListener('input', applyFilters);

        if (toggleFiltersBtn && filterPopover) {
            toggleFiltersBtn.onclick = () => filterPopover.classList.toggle('show');
        }

        if (clearFiltersBtn) {
            clearFiltersBtn.onclick = () => {
                searchInput.value = '';
                if (filterPriority) filterPriority.value = 'all';
                if (filterTag) filterTag.value = '';
                applyFilters();
            };
        }
    }

    setupRealtimeSync() {
        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY) {
                this.data = KanbanStorage.loadData();
                this.renderBoard();
                this.updateStorageMeter();
            }
        });
    }

    renderPresence(presenceState) {
        const avatarsGroupEl = document.getElementById('avatarsGroup');
        if (!avatarsGroupEl) return;
        avatarsGroupEl.innerHTML = '';

        const uniqueOthers = new Map();
        for (const tid in presenceState) {
            const user = presenceState[tid][0]?.user;
            if (user && user.name !== this.userIdentity?.name) {
                uniqueOthers.set(user.name, user);
            }
        }

        let html = '';
        let zIndex = uniqueOthers.size + 1;
        uniqueOthers.forEach((user) => {
            html += `<div class="avatar" style="background-color: ${user.color}; z-index: ${zIndex}" title="${user.name}">${user.name.charAt(0)}</div>`;
            zIndex--;
        });
        avatarsGroupEl.innerHTML = html;
    }

    updateStorageMeter() {
        if (localStorage.getItem('kanban_auth_mode') !== 'guest') return;
        const percentage = KanbanStorage.getStoragePercentage();
        const valueEl = document.getElementById('storageValue');
        if (valueEl) valueEl.textContent = `${percentage.toFixed(2)}%`;
    }

    renderBoard() {
        const boardEl = document.getElementById('board');
        if (!boardEl) return;
        boardEl.innerHTML = '';

        this.data.columns.forEach(col => {
            const colEl = document.createElement('div');
            colEl.className = 'column';
            colEl.dataset.colId = col.id;

            const headerEl = document.createElement('div');
            headerEl.className = 'column-header';
            headerEl.innerHTML = `
                <div class="column-title">
                    <span class="editable-title" style="${!col.title ? 'opacity: 0.5; font-style: italic;' : ''}" title="Clic para editar">${col.title ? this.escapeHtml(col.title) : 'escriba aqui'}</span>
                    <span class="column-count">${col.tasks.length}</span>
                </div>
                <div class="column-header-actions">
                    <button class="col-btn add-task-btn" title="Añadir Tarea">+</button>
                    ${col.tasks.length === 0 ? `<button class="col-btn delete-col-btn" title="Eliminar columna vacía">🗑️</button>` : ''}
                </div>
            `;

            const titleSpan = headerEl.querySelector('.editable-title');
            titleSpan.onclick = () => this.editColumnTitle(col.id, titleSpan);

            if (col.tasks.length === 0) {
                headerEl.querySelector('.delete-col-btn').onclick = () => this.deleteColumn(col.id);
            }

            headerEl.querySelector('.add-task-btn').onclick = () => this.openModal(col.id);

            const listEl = document.createElement('div');
            listEl.className = 'task-list';
            listEl.dataset.colId = col.id;

            col.tasks.forEach(task => {
                listEl.appendChild(this.createTaskElement(task, col.id));
            });

            listEl.addEventListener('dragover', this.handleDragOver.bind(this));
            listEl.addEventListener('dragenter', this.handleDragEnter.bind(this));
            listEl.addEventListener('dragleave', this.handleDragLeave.bind(this));
            listEl.addEventListener('drop', this.handleDrop.bind(this));

            colEl.appendChild(headerEl);
            colEl.appendChild(listEl);
            boardEl.appendChild(colEl);
        });

        const addColEl = document.createElement('div');
        addColEl.className = 'add-column-placeholder';
        addColEl.innerHTML = '<span>+ Añadir Columna</span>';
        addColEl.onclick = () => this.addNewColumn();
        boardEl.appendChild(addColEl);
    }

    addNewColumn() {
        const newColId = 'col_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 5);
        this.data.columns.push({ id: newColId, title: '', tasks: [] });
        this.persist();
        this.renderBoard();
        const newColEl = document.querySelector(`.column[data-col-id="${newColId}"]`);
        if (newColEl) this.editColumnTitle(newColId, newColEl.querySelector('.editable-title'));
    }

    editColumnTitle(colId, spanEl) {
        const colIndex = this.data.columns.findIndex(c => c.id === colId);
        if (colIndex === -1) return;

        const currentTitle = this.data.columns[colIndex].title;
        const inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.className = 'edit-title-input';
        inputEl.value = currentTitle;
        spanEl.replaceWith(inputEl);
        inputEl.focus();

        const saveTitle = () => {
            const newTitle = inputEl.value.trim();
            if (newTitle !== currentTitle) {
                this.data.columns[colIndex].title = newTitle;
                this.persist();
            }
            this.renderBoard();
        };
        inputEl.onblur = saveTitle;
        inputEl.onkeydown = (e) => {
            if (e.key === 'Enter') inputEl.blur();
            else if (e.key === 'Escape') { inputEl.value = currentTitle; inputEl.blur(); }
        };
    }

    deleteColumn(colId) {
        ToastManager.showConfirm('¿Eliminar columna vacía?', () => {
            this.data.columns = this.data.columns.filter(c => c.id !== colId);
            this.persist();
            this.renderBoard();
        });
    }

    createTaskElement(task, colId) {
        const el = document.createElement('div');
        el.className = 'task-card';
        if (task.color) {
            el.style.borderLeft = `4px solid ${task.color}`;
            el.style.backgroundColor = `${task.color}15`;
        }
        el.draggable = true;
        el.dataset.taskId = task.id;
        el.dataset.colId = colId;

        const priorityClass = task.priority === 'High' ? 'prio-high' : (task.priority === 'Medium' ? 'prio-med' : 'prio-low');
        const priorityLabel = task.priority || 'Baja';
        
        let dateHtml = '';
        if (task.dueDate) {
            const isOverdue = new Date(task.dueDate) < new Date().setHours(0,0,0,0);
            dateHtml = `<div class="task-due-date ${isOverdue ? 'overdue' : ''}">📅 ${task.dueDate}</div>`;
        }

        // Progress Bar for Subtasks
        let progressHtml = '';
        if (task.subtasks && task.subtasks.length > 0) {
            const completed = task.subtasks.filter(s => s.completed).length;
            const percent = (completed / task.subtasks.length) * 100;
            progressHtml = `
                <div class="task-progress-container">
                    <div class="task-progress-bar" style="width: ${percent}%"></div>
                    <span class="task-progress-text">${completed}/${task.subtasks.length}</span>
                </div>
            `;
        }

        el.innerHTML = `
            <div class="task-header">
                <span class="priority-badge ${priorityClass}">${priorityLabel}</span>
            </div>
            <div class="task-title">${this.escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-desc">${this.escapeHtml(task.description)}</div>` : ''}
            ${dateHtml}
            ${progressHtml}
            ${task.tags && task.tags.length > 0 ? `
                <div class="task-tags">
                    ${task.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('')}
                </div>
            ` : ''}
            <div class="task-actions">
                <button class="delete-task" title="Eliminar">&times;</button>
            </div>
        `;
        el.querySelector('.delete-task').onclick = (e) => {
            e.stopPropagation();
            this.deleteTask(colId, task.id);
        };
        el.addEventListener('dragstart', this.handleDragStart.bind(this));
        el.addEventListener('dragend', this.handleDragEnd.bind(this));
        el.addEventListener('dblclick', () => this.openTaskDetailModal(colId, task.id));
        return el;
    }

    setupModal() {
        const cancelBtn = document.getElementById('cancelTaskBtn');
        const saveBtn = document.getElementById('saveTaskBtn');
        if (cancelBtn) cancelBtn.onclick = () => this.closeModal();
        if (saveBtn) saveBtn.onclick = () => this.saveNewTask();

        const modal = document.querySelector('#taskModalToggle .modal');
        if (modal && !document.getElementById('newTaskPrioContainer')) {
            const prioCont = document.createElement('div');
            prioCont.id = 'newTaskPrioContainer';
            prioCont.className = 'input-group';
            prioCont.innerHTML = `
                <label class="detail-label">Prioridad</label>
                <select id="newTaskPriority" class="modal-input">
                    <option value="Low">Baja</option>
                    <option value="Medium">Media</option>
                    <option value="High">Alta</option>
                </select>
            `;
            
            const dateCont = document.createElement('div');
            dateCont.className = 'input-group';
            dateCont.innerHTML = `
                <label class="detail-label">Fecha de Vencimiento</label>
                <input type="date" id="newTaskDueDate" class="modal-input">
            `;

            const tagsCont = document.createElement('div');
            tagsCont.className = 'input-group';
            tagsCont.innerHTML = `
                <label class="detail-label">Etiquetas (separadas por coma)</label>
                <input type="text" id="newTaskTags" class="modal-input" placeholder="ej: urgente, bug, diseño">
            `;

            modal.insertBefore(prioCont, modal.querySelector('.modal-actions'));
            modal.insertBefore(dateCont, modal.querySelector('.modal-actions'));
            modal.insertBefore(tagsCont, modal.querySelector('.modal-actions'));

            // Color Picker
            const pickerCont = document.createElement('div');
            pickerCont.id = 'newTaskColorPicker';
            pickerCont.className = 'color-picker-container';
            pickerCont.innerHTML = '<label class="detail-label" style="width:100%">Color de la tarjeta</label>';
            ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 'transparent'].forEach(c => {
                const opt = document.createElement('div');
                opt.className = 'color-option' + (c === 'transparent' ? ' active' : '');
                opt.style.backgroundColor = c === 'transparent' ? 'rgba(255,255,255,0.1)' : c;
                opt.dataset.color = c;
                opt.onclick = () => {
                    pickerCont.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                };
                pickerCont.appendChild(opt);
            });
            modal.insertBefore(pickerCont, modal.querySelector('.modal-actions'));
        }
    }

    openModal(colId) {
        this.currentColForNewTask = colId;
        const modal = document.getElementById('taskModalToggle');
        if (modal) modal.style.display = 'flex';
        const titleInput = document.getElementById('taskTitle');
        if (titleInput) { titleInput.value = ''; titleInput.focus(); }
        const descInput = document.getElementById('taskDesc');
        if (descInput) descInput.value = '';
    }

    closeModal() {
        this.currentColForNewTask = null;
        const modal = document.getElementById('taskModalToggle');
        if (modal) modal.style.display = 'none';
    }

    saveNewTask() {
        if (!this.currentColForNewTask) return;
        const titleInput = document.getElementById('taskTitle');
        const descInput = document.getElementById('taskDesc');
        const prioInput = document.getElementById('newTaskPriority');
        const tagsInput = document.getElementById('newTaskTags');
        const dateInput = document.getElementById('newTaskDueDate');

        const title = titleInput?.value.trim() || '';
        const desc = descInput?.value.trim() || '';
        const priority = prioInput?.value || 'Low';
        const tags = tagsInput?.value.split(',').map(t => t.trim()).filter(t => t !== '') || [];
        const dueDate = dateInput?.value || null;

        if (!title) { ToastManager.showAlert('El título es obligatorio'); return; }

        const colIndex = this.data.columns.findIndex(c => c.id === this.currentColForNewTask);
        if (colIndex !== -1) {
            const colorOpt = document.querySelector('#newTaskColorPicker .color-option.active');
            const color = colorOpt?.dataset.color || 'transparent';
            this.data.columns[colIndex].tasks.push({
                id: 'task_' + Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
                title, description: desc, priority, tags, dueDate,
                color: color === 'transparent' ? undefined : color,
                createdAt: Date.now()
            });
            this.persist();
            this.renderBoard();
            this.closeModal();
            this.updateStorageMeter();
        }
    }

    deleteTask(colId, taskId) {
        ToastManager.showConfirm('¿Eliminar tarea?', () => {
            const colIndex = this.data.columns.findIndex(c => c.id === colId);
            if (colIndex !== -1) {
                this.data.columns[colIndex].tasks = this.data.columns[colIndex].tasks.filter(t => t.id !== taskId);
                this.persist();
                this.renderBoard();
                this.updateStorageMeter();
            }
        });
    }

    setupTaskDetailModal() {
        const closeBtn = document.getElementById('closeDetailBtn');
        const saveBtn = document.getElementById('saveDetailBtn');
        const fileInput = document.getElementById('taskAttachmentInput');
        if (closeBtn) closeBtn.onclick = () => this.closeTaskDetailModal();
        if (saveBtn) saveBtn.onclick = () => this.saveTaskDetails();
        if (fileInput) fileInput.addEventListener('change', this.handleFileUpload.bind(this));

        const detailSide = document.querySelector('.detail-side-col');
        if (detailSide && !document.getElementById('detailTaskColorPicker')) {
            const pickerCont = document.createElement('div');
            pickerCont.id = 'detailTaskColorPicker';
            pickerCont.className = 'color-picker-container';
            pickerCont.style.marginTop = '1rem';
            pickerCont.innerHTML = '<label class="detail-label" style="width:100%">Color Tarjeta</label>';
            ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', 'transparent'].forEach(c => {
                const opt = document.createElement('div');
                opt.className = 'color-option';
                opt.style.backgroundColor = c === 'transparent' ? 'rgba(255,255,255,0.1)' : c;
                opt.dataset.color = c;
                opt.onclick = () => {
                    pickerCont.querySelectorAll('.color-option').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                };
                pickerCont.appendChild(opt);
            });
            detailSide.appendChild(pickerCont);
        }

        // Checklist Section
        if (detailSide && !document.getElementById('subtaskContainer')) {
            const subCont = document.createElement('div');
            subCont.id = 'subtaskContainer';
            subCont.className = 'subtask-section';
            subCont.innerHTML = `
                <label class="detail-label">Subtareas</label>
                <div id="subtaskList" class="subtask-list"></div>
                <div class="subtask-input-group">
                    <input type="text" id="newSubtaskText" class="modal-input" placeholder="Añadir paso...">
                    <button id="addSubtaskBtn" class="action-icon-btn">+</button>
                </div>
            `;
            detailSide.appendChild(subCont);
            
            const addBtn = document.getElementById('addSubtaskBtn');
            if (addBtn) addBtn.onclick = () => this.addSubtask();
        }

        this.setupRichTextEditor();
    }
    }

    openTaskDetailModal(colId, taskId) {
        this.currentDetailColId = colId;
        this.currentDetailTaskId = taskId;
        const col = this.data.columns.find(c => c.id === colId);
        if (!col) return;
        const task = col.tasks.find(t => t.id === taskId);
        if (!task) return;

        const modal = document.getElementById('taskDetailModalOverlay');
        const titleInput = document.getElementById('detailTaskTitle');
        const descEditor = document.getElementById('detailTaskDescEditor');
        if (modal) modal.style.display = 'flex';
        if (titleInput) titleInput.value = task.title;
        if (descEditor) descEditor.innerHTML = task.description || '';

        const picker = document.getElementById('detailTaskColorPicker');
        if (picker) {
            picker.querySelectorAll('.color-option').forEach(o => {
                o.classList.remove('active');
                if (o.dataset.color === (task.color || 'transparent')) o.classList.add('active');
            });
        }
        this.renderAttachments(task.attachments || []);
        this.renderSubtasks(task.subtasks || []);
    }

    closeTaskDetailModal() {
        this.currentDetailTaskId = null;
        this.currentDetailColId = null;
        const modal = document.getElementById('taskDetailModalOverlay');
        if (modal) modal.style.display = 'none';
    }

    saveTaskDetails() {
        if (!this.currentDetailColId || !this.currentDetailTaskId) return;
        const titleInput = document.getElementById('detailTaskTitle');
        const descEditor = document.getElementById('detailTaskDescEditor');
        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        if (colIndex !== -1) {
            const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
            if (taskIndex !== -1) {
                const title = titleInput.value.trim();
                if (!title) { ToastManager.showAlert('Título obligatorio'); return; }
                const colorOpt = document.querySelector('#detailTaskColorPicker .color-option.active');
                const color = colorOpt?.dataset.color || 'transparent';
                this.data.columns[colIndex].tasks[taskIndex].title = title;
                this.data.columns[colIndex].tasks[taskIndex].description = descEditor.innerHTML.trim();
                this.data.columns[colIndex].tasks[taskIndex].color = color === 'transparent' ? undefined : color;
                this.persist();
                this.renderBoard();
                this.closeTaskDetailModal();
                this.updateStorageMeter();
            }
        }
    }

    handleFileUpload(e) {
        const input = e.target;
        if (!input.files?.length || !this.currentDetailColId || !this.currentDetailTaskId) return;
        const file = input.files[0];
        if (KanbanStorage.getStoragePercentage() >= 95) {
            ToastManager.showAlert('Almacenamiento lleno');
            input.value = ''; return;
        }
        if (file.size > 500 * 1024) {
            ToastManager.showAlert('Máximo 500KB');
            input.value = ''; return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const dataUrl = event.target?.result;
            const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
            if (colIndex !== -1) {
                const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
                if (taskIndex !== -1) {
                    const task = this.data.columns[colIndex].tasks[taskIndex];
                    if (!task.attachments) task.attachments = [];
                    task.attachments.push({
                        id: 'att_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                        name: file.name, type: file.type, dataUrl: dataUrl
                    });
                    try {
                        this.persist();
                        this.renderAttachments(task.attachments);
                        this.renderBoard();
                        this.updateStorageMeter();
                    } catch (err) {
                        ToastManager.showAlert('Error de almacenamiento');
                        task.attachments.pop();
                    }
                }
            }
            input.value = '';
        };
        reader.readAsDataURL(file);
    }

    renderAttachments(attachments) {
        const container = document.getElementById('detailAttachmentsList');
        if (!container) return;
        container.innerHTML = '';
        if (attachments.length === 0) {
            container.innerHTML = '<span style="color:var(--text-secondary); font-size:0.85rem;">No hay archivos adjuntos.</span>';
            return;
        }
        attachments.forEach(att => {
            const isImage = att.type.startsWith('image/');
            const el = document.createElement('div');
            el.className = 'attachment-item';
            const previewHtml = isImage ? `<img src="${att.dataUrl}" class="att-preview-img" alt="${this.escapeHtml(att.name)}">` : `<div class="att-preview-doc">📄</div>`;
            el.innerHTML = `
                <a href="${att.dataUrl}" download="${this.escapeHtml(att.name)}" class="att-link" target="_blank">
                    ${previewHtml}
                    <span class="att-name">${this.escapeHtml(att.name)}</span>
                </a>
                <button class="delete-att-btn" title="Eliminar">&times;</button>
            `;
            el.querySelector('.delete-att-btn').onclick = (e) => {
                e.stopPropagation();
                ToastManager.showConfirm('¿Eliminar archivo?', () => this.deleteAttachment(att.id));
            };
            container.appendChild(el);
        });
    }

    deleteAttachment(attId) {
        if (!this.currentDetailColId || !this.currentDetailTaskId) return;
        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        if (colIndex !== -1) {
            const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
            if (taskIndex !== -1) {
                const task = this.data.columns[colIndex].tasks[taskIndex];
                if (task.attachments) {
                    task.attachments = task.attachments.filter(a => a.id !== attId);
                    this.persist();
                    this.renderAttachments(task.attachments);
                    this.updateStorageMeter();
                }
            }
        }
    }

    handleDragStart(e) {
        const target = e.target;
        this.currentDraggedTaskId = target.dataset.taskId || null;
        this.currentDraggedFromColId = target.dataset.colId || null;
        target.classList.add('dragging');
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', this.currentDraggedTaskId || '');
        }
    }

    handleDragEnd(e) {
        e.target.classList.remove('dragging');
        this.currentDraggedTaskId = null;
        this.currentDraggedFromColId = null;
        document.querySelectorAll('.column').forEach(c => c.classList.remove('drag-over'));
    }

    handleDragOver(e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    }

    handleDragEnter(e) {
        e.preventDefault();
        const col = e.currentTarget.closest('.column');
        if (col) col.classList.add('drag-over');
    }

    handleDragLeave(e) {
        const col = e.currentTarget.closest('.column');
        if (col) col.classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        const list = e.currentTarget;
        const col = list.closest('.column');
        if (col) col.classList.remove('drag-over');
        const toColId = list.dataset.colId;
        if (!toColId || !this.currentDraggedTaskId || !this.currentDraggedFromColId) return;
        if (toColId === this.currentDraggedFromColId) {
            // Reordenar en la misma columna
            const colIndex = this.data.columns.findIndex(c => c.id === toColId);
            const tasks = this.data.columns[colIndex].tasks;
            const taskIndex = tasks.findIndex(t => t.id === this.currentDraggedTaskId);
            const [task] = tasks.splice(taskIndex, 1);
            
            const afterElement = this.getDragAfterElement(list, e.clientY);
            const newIndex = afterElement ? tasks.findIndex(t => t.id === afterElement.dataset.taskId) : tasks.length;
            
            tasks.splice(newIndex, 0, task);
            this.persist();
            this.renderBoard();
            return;
        }

        const fromColIndex = this.data.columns.findIndex(c => c.id === this.currentDraggedFromColId);
        const toColIndex = this.data.columns.findIndex(c => c.id === toColId);

        if (fromColIndex !== -1 && toColIndex !== -1) {
            const taskIndex = this.data.columns[fromColIndex].tasks.findIndex(t => t.id === this.currentDraggedTaskId);
            if (taskIndex !== -1) {
                const [task] = this.data.columns[fromColIndex].tasks.splice(taskIndex, 1);
                task.completedAt = (toColIndex === this.data.columns.length - 1) ? Date.now() : undefined;
                
                const afterElement = this.getDragAfterElement(list, e.clientY);
                const newIndex = afterElement ? this.data.columns[toColIndex].tasks.findIndex(t => t.id === afterElement.dataset.taskId) : this.data.columns[toColIndex].tasks.length;
                
                this.data.columns[toColIndex].tasks.splice(newIndex, 0, task);
                this.persist();
                this.renderBoard();
                this.updateStorageMeter();
            }
        }
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    renderSubtasks(subtasks) {
        const listEl = document.getElementById('subtaskList');
        if (!listEl) return;
        listEl.innerHTML = '';
        subtasks.forEach((sub, index) => {
            const item = document.createElement('div');
            item.className = `subtask-item ${sub.completed ? 'completed' : ''}`;
            item.innerHTML = `
                <input type="checkbox" ${sub.completed ? 'checked' : ''} data-index="${index}">
                <span class="subtask-text">${this.escapeHtml(sub.text)}</span>
                <button class="delete-subtask" data-index="${index}">&times;</button>
            `;
            item.querySelector('input').onclick = () => this.toggleSubtask(index);
            item.querySelector('.delete-subtask').onclick = () => this.deleteSubtask(index);
            listEl.appendChild(item);
        });
    }

    addSubtask() {
        const input = document.getElementById('newSubtaskText');
        if (!input || !input.value.trim()) return;
        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
        const task = this.data.columns[colIndex].tasks[taskIndex];
        if (!task.subtasks) task.subtasks = [];
        task.subtasks.push({ id: Date.now(), text: input.value.trim(), completed: false });
        input.value = '';
        this.renderSubtasks(task.subtasks);
        this.renderBoard();
    }

    toggleSubtask(index) {
        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
        const task = this.data.columns[colIndex].tasks[taskIndex];
        task.subtasks[index].completed = !task.subtasks[index].completed;
        this.renderSubtasks(task.subtasks);
        this.renderBoard();
    }

    deleteSubtask(index) {
        const colIndex = this.data.columns.findIndex(c => c.id === this.currentDetailColId);
        const taskIndex = this.data.columns[colIndex].tasks.findIndex(t => t.id === this.currentDetailTaskId);
        const task = this.data.columns[colIndex].tasks[taskIndex];
        task.subtasks.splice(index, 1);
        this.renderSubtasks(task.subtasks);
        this.renderBoard();
    }

    escapeHtml(unsafe) {
        return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }
}
