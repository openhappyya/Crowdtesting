const { ipcRenderer } = require('electron');

let appData = {
  subjects: [],
  tasks: [],
  plans: [],
  completedTasks: [],
  examDate: null,
  settings: {
    dailyReminderTime: '20:00',
    weeklyReminderDay: 0
  }
};

let currentWeekStart = getStartOfWeek(new Date());
let selectedDate = null;
let editingSubjectId = null;
let editingTaskId = null;
let editingPlanId = null;

async function loadData() {
  appData = await ipcRenderer.invoke('load-data');
  updateUI();
}

async function saveData() {
  await ipcRenderer.invoke('save-data', appData);
  updateUI();
}

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

function formatDateDisplay(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function updateUI() {
  updateCountdown();
  updateStats();
  renderTodayTasks();
  renderSubjectsProgress();
  renderSubjects();
  renderTasks();
  renderPlans();
  renderCalendarWeek();
  updateSettingsUI();
}

function updateCountdown() {
  const countdownEl = document.getElementById('countdownDays');
  if (appData.examDate) {
    const exam = new Date(appData.examDate);
    const today = new Date();
    const diff = Math.ceil((exam - today) / (1000 * 60 * 60 * 24));
    countdownEl.textContent = diff > 0 ? diff : 0;
  } else {
    countdownEl.textContent = '--';
  }
}

function updateStats() {
  document.getElementById('statSubjects').textContent = appData.subjects.length;
  document.getElementById('statTasks').textContent = appData.tasks.length;
  document.getElementById('statCompleted').textContent = appData.tasks.filter(t => t.completed).length;
  
  const completion = appData.tasks.length > 0 
    ? Math.round((appData.tasks.filter(t => t.completed).length / appData.tasks.length) * 100)
    : 0;
  document.getElementById('statCompletion').textContent = completion + '%';
}

function renderTodayTasks() {
  const container = document.getElementById('todayTasksList');
  const today = formatDate(new Date());
  const todayTasks = appData.tasks.filter(t => t.date === today);

  if (todayTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎯</div>
        <div class="empty-text">今天还没有任务</div>
        <div class="empty-subtext">点击上方按钮添加新任务</div>
      </div>
    `;
    return;
  }

  container.innerHTML = todayTasks.map(task => renderTaskItem(task)).join('');
}

function renderSubjectsProgress() {
  const container = document.getElementById('subjectsProgressList');
  
  if (appData.subjects.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 40px 20px;">
        <div class="empty-text">还没有添加科目</div>
      </div>
    `;
    return;
  }

  container.innerHTML = appData.subjects.map(subject => {
    const progress = Math.min(100, Math.round((subject.completedChapters || 0) / subject.chapters * 100));
    return `
      <div style="margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="font-weight: 600;">${subject.name}</span>
          <span style="color: #64748b; font-size: 14px;">${subject.completedChapters || 0} / ${subject.chapters} 章</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${progress}%; background: ${subject.color};"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderSubjects() {
  const container = document.getElementById('subjectsList');
  
  if (appData.subjects.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-icon">📚</div>
        <div class="empty-text">还没有添加科目</div>
        <div class="empty-subtext">点击上方按钮添加第一个科目</div>
      </div>
    `;
    return;
  }

  container.innerHTML = appData.subjects.map(subject => {
    const progress = Math.min(100, Math.round((subject.completedChapters || 0) / subject.chapters * 100));
    return `
      <div class="subject-card">
        <div class="subject-header">
          <span class="subject-name">${subject.name}</span>
          <div class="subject-color" style="background: ${subject.color};"></div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${progress}%; background: ${subject.color};"></div>
        </div>
        <div class="progress-text">完成 ${progress}% · ${subject.completedChapters || 0}/${subject.chapters} 章</div>
        <div style="margin-top: 16px; display: flex; gap: 8px;">
          <button class="btn btn-secondary" style="flex: 1; padding: 8px;" onclick="editSubject('${subject.id}')">编辑</button>
          <button class="btn btn-danger" style="padding: 8px;" onclick="deleteSubject('${subject.id}')">删除</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderTasks() {
  const container = document.getElementById('tasksList');
  
  if (appData.tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✅</div>
        <div class="empty-text">还没有任务</div>
        <div class="empty-subtext">点击上方按钮添加第一个任务</div>
      </div>
    `;
    return;
  }

  container.innerHTML = appData.tasks.map(task => renderTaskItem(task)).join('');
}

function renderTaskItem(task) {
  const subject = appData.subjects.find(s => s.id === task.subjectId);
  return `
    <div class="task-item ${task.completed ? 'completed' : ''}">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="toggleTask('${task.id}')">
        ${task.completed ? '✓' : ''}
      </div>
      <div class="task-content">
        <div class="task-title">${task.title}</div>
        <div class="task-meta">
          <span>${formatDateDisplay(task.date)}</span>
          <span>📝 ${task.questions || 1} 题</span>
          ${subject ? `<span class="task-badge badge-subject">${subject.name}</span>` : ''}
          ${task.completed ? `<span class="task-badge badge-completed">已完成</span>` : ''}
        </div>
      </div>
      ${!task.completed ? `<button class="btn btn-secondary" style="padding: 8px;" onclick="editTask('${task.id}')">编辑</button>` : ''}
      <button class="btn btn-danger" style="padding: 8px;" onclick="deleteTask('${task.id}')">删除</button>
    </div>
  `;
}

function renderPlans() {
  const container = document.getElementById('plansList');
  
  if (appData.plans.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-text">还没有创建计划</div>
        <div class="empty-subtext">点击上方按钮创建第一个复习计划</div>
      </div>
    `;
    return;
  }

  container.innerHTML = appData.plans.map(plan => {
    const repeatLabels = { none: '不重复', weekly: '每周重复', biweekly: '每两周重复' };
    const taskCount = (plan.tasks || []).length;
    return `
      <div class="task-item">
        <div class="task-content">
          <div class="task-title">${plan.name}</div>
          <div class="task-meta">
            <span>📅 ${formatDateDisplay(plan.startDate)} - ${formatDateDisplay(plan.endDate)}</span>
            <span>📝 ${taskCount} 个任务模板</span>
            <span class="task-badge badge-plan">${repeatLabels[plan.repeat]}</span>
          </div>
        </div>
        <button class="btn btn-secondary" style="padding: 8px;" onclick="editPlan('${plan.id}')">编辑</button>
        <button class="btn btn-primary" style="padding: 8px;" onclick="openApplyPlanModal('${plan.id}')">应用</button>
        <button class="btn btn-danger" style="padding: 8px;" onclick="deletePlan('${plan.id}')">删除</button>
      </div>
    `;
  }).join('');
}

function renderCalendarWeek() {
  const container = document.getElementById('calendarWeek');
  const weekRangeTitle = document.getElementById('weekRangeTitle');
  
  const endOfWeek = new Date(currentWeekStart);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  
  weekRangeTitle.textContent = `${currentWeekStart.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })} - ${endOfWeek.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}`;

  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(currentWeekStart);
    date.setDate(date.getDate() + i);
    days.push(date);
  }

  const today = formatDate(new Date());

  container.innerHTML = days.map(date => {
    const dateStr = formatDate(date);
    const isToday = dateStr === today;
    const isSelected = selectedDate === dateStr;
    const dayTasks = appData.tasks.filter(t => t.date === dateStr);
    const completedCount = dayTasks.filter(t => t.completed).length;

    return `
      <div class="calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" onclick="selectDay('${dateStr}')">
        <div class="calendar-day-number">${date.getDate()}</div>
        <div class="calendar-day-name">${['一', '二', '三', '四', '五', '六', '日'][date.getDay() === 0 ? 6 : date.getDay() - 1]}</div>
        <div class="calendar-indicators">
          ${dayTasks.length > 0 ? `<div class="indicator-dot" style="background: #667eea;"></div>` : ''}
          ${completedCount > 0 ? `<div class="indicator-dot" style="background: #22c55e;"></div>` : ''}
        </div>
      </div>
    `;
  }).join('');

  if (selectedDate) {
    renderDayDetails();
  }
}

function selectDay(dateStr) {
  selectedDate = dateStr;
  renderCalendarWeek();
  renderDayDetails();
}

function isPastDate(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(dateStr);
  selectedDate.setHours(0, 0, 0, 0);
  return selectedDate < today;
}

function renderDayDetails() {
  const titleEl = document.getElementById('selectedDayTitle');
  const contentEl = document.getElementById('dayDetailsContent');
  
  titleEl.textContent = formatDateDisplay(selectedDate);
  
  const dayTasks = appData.tasks.filter(t => t.date === selectedDate);
  const plannedTasks = dayTasks.filter(t => !t.completed);
  const completedTasks = dayTasks.filter(t => t.completed);
  const isPast = isPastDate(selectedDate);

  contentEl.innerHTML = `
    <div style="margin-bottom: 24px;">
      <h4 class="section-title">📋 计划任务</h4>
      ${plannedTasks.length === 0 ? `
        <p style="color: #64748b; text-align: center; padding: 20px;">暂无计划任务</p>
      ` : plannedTasks.map(task => renderTaskItem(task)).join('')}
    </div>
    
    <div style="margin-bottom: 24px;">
      <h4 class="section-title">✅ 已完成</h4>
      ${completedTasks.length === 0 ? `
        <p style="color: #64748b; text-align: center; padding: 20px;">暂无完成记录</p>
      ` : completedTasks.map(task => renderTaskItem(task)).join('')}
    </div>
    
    ${isPast ? `
      <p style="color: #dc2626; text-align: center; padding: 12px; background: #fee2e2; border-radius: 10px;">
        ⚠️ 该日期已过去，无法添加新任务
      </p>
    ` : `
      <button class="btn btn-primary" onclick="openTaskModalForDate('${selectedDate}')">+ 添加当日任务</button>
    `}
  `;
}

function prevWeek() {
  currentWeekStart.setDate(currentWeekStart.getDate() - 7);
  renderCalendarWeek();
}

function nextWeek() {
  currentWeekStart.setDate(currentWeekStart.getDate() + 7);
  renderCalendarWeek();
}

function updateSettingsUI() {
  document.getElementById('examDateInput').value = appData.examDate || '';
  document.getElementById('dailyReminderInput').value = appData.settings.dailyReminderTime;
}

function openModal(modalId) {
  document.getElementById(modalId).classList.add('show');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('show');
  editingSubjectId = null;
  editingTaskId = null;
}

function openSubjectModal() {
  editingSubjectId = null;
  document.getElementById('subjectName').value = '';
  document.getElementById('subjectColor').value = '#667eea';
  document.getElementById('subjectChapters').value = '10';
  openModal('subjectModal');
}

function editSubject(id) {
  const subject = appData.subjects.find(s => s.id === id);
  editingSubjectId = id;
  document.getElementById('subjectName').value = subject.name;
  document.getElementById('subjectColor').value = subject.color;
  document.getElementById('subjectChapters').value = subject.chapters;
  openModal('subjectModal');
}

function saveSubject(event) {
  event.preventDefault();
  
  const subjectData = {
    name: document.getElementById('subjectName').value,
    color: document.getElementById('subjectColor').value,
    chapters: parseInt(document.getElementById('subjectChapters').value),
    completedChapters: 0
  };

  if (editingSubjectId) {
    const index = appData.subjects.findIndex(s => s.id === editingSubjectId);
    subjectData.completedChapters = appData.subjects[index].completedChapters;
    appData.subjects[index] = { ...appData.subjects[index], ...subjectData };
  } else {
    appData.subjects.push({
      id: generateId(),
      ...subjectData
    });
  }

  saveData();
  closeModal('subjectModal');
}

function deleteSubject(id) {
  if (confirm('确定要删除这个科目吗？')) {
    appData.subjects = appData.subjects.filter(s => s.id !== id);
    saveData();
  }
}

function openTaskModal() {
  editingTaskId = null;
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDate').value = formatDate(new Date());
  document.getElementById('taskQuestions').value = '1';
  document.getElementById('taskReminder').value = '';
  
  const subjectSelect = document.getElementById('taskSubject');
  subjectSelect.innerHTML = '<option value="">无科目</option>' + 
    appData.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  
  openModal('taskModal');
}

function openTaskModalForDate(dateStr) {
  openTaskModal();
  document.getElementById('taskDate').value = dateStr;
}

function editTask(id) {
  const task = appData.tasks.find(t => t.id === id);
  if (task.completed) {
    alert('已完成的任务不可修改');
    return;
  }
  
  editingTaskId = id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDate').value = task.date;
  document.getElementById('taskQuestions').value = task.questions || 1;
  document.getElementById('taskReminder').value = task.reminderTime || '';
  
  const subjectSelect = document.getElementById('taskSubject');
  subjectSelect.innerHTML = '<option value="">无科目</option>' + 
    appData.subjects.map(s => `<option value="${s.id}" ${s.id === task.subjectId ? 'selected' : ''}>${s.name}</option>`).join('');
  
  openModal('taskModal');
}

function saveTask(event) {
  event.preventDefault();
  
  const taskData = {
    title: document.getElementById('taskTitle').value,
    subjectId: document.getElementById('taskSubject').value,
    date: document.getElementById('taskDate').value,
    questions: parseInt(document.getElementById('taskQuestions').value),
    reminderTime: document.getElementById('taskReminder').value || null
  };

  if (editingTaskId) {
    const index = appData.tasks.findIndex(t => t.id === editingTaskId);
    taskData.completed = appData.tasks[index].completed;
    appData.tasks[index] = { ...appData.tasks[index], ...taskData };
  } else {
    appData.tasks.push({
      id: generateId(),
      ...taskData,
      completed: false
    });
  }

  saveData();
  closeModal('taskModal');
}

function toggleTask(id) {
  const task = appData.tasks.find(t => t.id === id);
  task.completed = !task.completed;
  
  if (task.completed && task.subjectId) {
    const subject = appData.subjects.find(s => s.id === task.subjectId);
    if (subject) {
      subject.completedChapters = (subject.completedChapters || 0) + 1;
    }
  }

  saveData();
}

function deleteTask(id) {
  if (confirm('确定要删除这个任务吗？')) {
    appData.tasks = appData.tasks.filter(t => t.id !== id);
    saveData();
  }
}

function openPlanModal() {
  document.getElementById('planName').value = '';
  document.getElementById('planStartDate').value = formatDate(new Date());
  document.getElementById('planEndDate').value = formatDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  document.getElementById('planRepeat').value = 'none';
  openModal('planModal');
}

function savePlan(event) {
  event.preventDefault();
  
  appData.plans.push({
    id: generateId(),
    name: document.getElementById('planName').value,
    startDate: document.getElementById('planStartDate').value,
    endDate: document.getElementById('planEndDate').value,
    repeat: document.getElementById('planRepeat').value,
    tasks: []
  });

  saveData();
  closeModal('planModal');
}

function editPlan(id) {
  editingPlanId = id;
  const plan = appData.plans.find(p => p.id === id);
  document.getElementById('editPlanName').textContent = plan.name;
  document.getElementById('applyPlanDate').value = formatDate(new Date());
  
  const subjectSelect = document.getElementById('planTaskSubject');
  subjectSelect.innerHTML = '<option value="">无科目</option>' + 
    appData.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  
  renderExistingTasks();
  renderPlanTasks();
  openModal('editPlanModal');
}

function renderExistingTasks() {
  const container = document.getElementById('existingTasksList');
  const uniqueTasks = [];
  const seenTitles = new Set();
  
  appData.tasks.forEach(task => {
    if (!seenTitles.has(task.title)) {
      seenTitles.add(task.title);
      uniqueTasks.push(task);
    }
  });
  
  if (uniqueTasks.length === 0) {
    container.innerHTML = '<p style="color: #64748b; text-align: center; padding: 20px;">暂无历史任务</p>';
    return;
  }
  
  container.innerHTML = uniqueTasks.map(task => {
    const subject = appData.subjects.find(s => s.id === task.subjectId);
    return `
      <div style="display: flex; align-items: center; gap: 12px; padding: 8px; border-radius: 8px; margin-bottom: 4px; background: #f8fafc;">
        <input type="checkbox" class="existing-task-checkbox" data-title="${task.title}" data-subject="${task.subjectId || ''}" data-questions="${task.questions || 1}" style="width: 18px; height: 18px; cursor: pointer;">
        <div style="flex: 1;">
          <div style="font-weight: 500;">${task.title}</div>
          <div style="font-size: 12px; color: #64748b;">
            ${subject ? subject.name : '无科目'} · ${task.questions || 1} 题
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function addSelectedTasksToPlan() {
  const checkboxes = document.querySelectorAll('.existing-task-checkbox:checked');
  const plan = appData.plans.find(p => p.id === editingPlanId);
  if (!plan.tasks) plan.tasks = [];
  
  let addedCount = 0;
  checkboxes.forEach(checkbox => {
    const title = checkbox.dataset.title;
    const subjectId = checkbox.dataset.subject || null;
    const questions = parseInt(checkbox.dataset.questions) || 1;
    
    const exists = plan.tasks.some(t => t.title === title);
    if (!exists) {
      plan.tasks.push({
        title: title,
        subjectId: subjectId,
        questions: questions
      });
      addedCount++;
    }
  });
  
  if (addedCount > 0) {
    saveData();
    renderPlanTasks();
    alert(`已添加 ${addedCount} 个任务到计划组`);
  } else {
    alert('没有选中新任务或选中的任务已存在于计划组中');
  }
}

function openApplyPlanModal(id) {
  editPlan(id);
}

function renderPlanTasks() {
  const plan = appData.plans.find(p => p.id === editingPlanId);
  const container = document.getElementById('planTasksList');
  const tasks = plan.tasks || [];
  
  if (tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 30px;">
        <div class="empty-text">还没有添加任务模板</div>
        <div class="empty-subtext">在上方添加任务到计划组</div>
      </div>
    `;
    return;
  }
  
  container.innerHTML = tasks.map((task, index) => {
    const subject = appData.subjects.find(s => s.id === task.subjectId);
    return `
      <div class="task-item" style="padding: 12px;">
        <div class="task-content">
          <div class="task-title">${task.title}</div>
          <div class="task-meta">
            ${subject ? `<span class="task-badge badge-subject">${subject.name}</span>` : ''}
            <span>📝 ${task.questions || 1} 题</span>
          </div>
        </div>
        <button class="btn btn-danger" style="padding: 6px;" onclick="removePlanTask(${index})">删除</button>
      </div>
    `;
  }).join('');
}

function addPlanTask() {
  const title = document.getElementById('planTaskTitle').value.trim();
  const subjectId = document.getElementById('planTaskSubject').value;
  
  if (!title) {
    alert('请输入任务名称');
    return;
  }
  
  const plan = appData.plans.find(p => p.id === editingPlanId);
  if (!plan.tasks) plan.tasks = [];
  
  plan.tasks.push({
    title: title,
    subjectId: subjectId,
    questions: 1
  });
  
  document.getElementById('planTaskTitle').value = '';
  saveData();
  renderPlanTasks();
}

function removePlanTask(index) {
  const plan = appData.plans.find(p => p.id === editingPlanId);
  plan.tasks.splice(index, 1);
  saveData();
  renderPlanTasks();
}

function applyPlanToDate() {
  const targetDate = document.getElementById('applyPlanDate').value;
  const plan = appData.plans.find(p => p.id === editingPlanId);
  const tasks = plan.tasks || [];
  
  if (tasks.length === 0) {
    alert('计划组中还没有任务，请先添加任务模板');
    return;
  }
  
  tasks.forEach(task => {
    appData.tasks.push({
      id: generateId(),
      title: task.title,
      subjectId: task.subjectId,
      date: targetDate,
      questions: task.questions || 1,
      reminderTime: null,
      completed: false
    });
  });
  
  saveData();
  ipcRenderer.invoke('show-notification', '计划应用成功', `已将「${plan.name}」应用到 ${formatDateDisplay(targetDate)}`);
  closeModal('editPlanModal');
}

function deletePlan(id) {
  if (confirm('确定要删除这个计划吗？')) {
    appData.plans = appData.plans.filter(p => p.id !== id);
    saveData();
  }
}

function saveExamDate() {
  appData.examDate = document.getElementById('examDateInput').value;
  saveData();
  ipcRenderer.invoke('show-notification', '考试日期已设置', `倒计时已开始，加油复习！`);
}

function saveSettings() {
  appData.settings.dailyReminderTime = document.getElementById('dailyReminderInput').value;
  saveData();
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    item.classList.add('active');
    document.getElementById(item.dataset.page).classList.add('active');
  });
});

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.classList.remove('show');
    }
  });
});

ipcRenderer.on('open-task-modal', () => {
  openTaskModal();
});

ipcRenderer.on('open-subject-modal', () => {
  openSubjectModal();
});

loadData();
selectDay(formatDate(new Date()));

setInterval(updateCountdown, 60000);
