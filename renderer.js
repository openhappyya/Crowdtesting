const { ipcRenderer } = require('electron');

let appData = {
  subjects: [],
  tasks: [],
  plans: [],
  planGroups: [],
  completedRecords: [],
  settings: {
    examDate: null,
    dailyReminderTime: '20:00',
    weeklyReminderEnabled: true
  }
};

let currentWeekStart = getStartOfWeek(new Date());
let selectedDate = formatDate(new Date());

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(date) {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

async function saveData() {
  await ipcRenderer.invoke('save-data', appData);
}

async function loadData() {
  const data = await ipcRenderer.invoke('load-data');
  appData = data;
  renderAll();
}

async function showNotification(title, body) {
  await ipcRenderer.invoke('show-notification', title, body);
}

function renderAll() {
  renderCountdown();
  renderCalendar();
  renderSubjects();
  renderTasks();
  renderPlans();
  renderPlanGroups();
  renderSettings();
  updateDayDetail();
  updateSubjectOptions();
}

function renderCountdown() {
  const countdownEl = document.getElementById('countdown-days');
  if (appData.settings.examDate) {
    const examDate = new Date(appData.settings.examDate);
    const today = new Date();
    const diff = Math.ceil((examDate - today) / (1000 * 60 * 60 * 24));
    countdownEl.textContent = diff > 0 ? diff : 0;
  } else {
    countdownEl.textContent = '--';
  }
}

function renderCalendar() {
  const calendarEl = document.getElementById('week-calendar');
  const weekDisplay = document.getElementById('current-week-display');
  
  const weekNum = Math.ceil((currentWeekStart - new Date(currentWeekStart.getFullYear(), 0, 1)) / (7 * 24 * 60 * 60 * 1000)) + 1;
  weekDisplay.textContent = `${currentWeekStart.getFullYear()}年第${weekNum}周`;
  
  calendarEl.innerHTML = '';
  const dayNames = ['一', '二', '三', '四', '五', '六', '日'];
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(currentWeekStart);
    date.setDate(date.getDate() + i);
    const dateStr = formatDate(date);
    const today = formatDate(new Date());
    const isToday = dateStr === today;
    const isSelected = dateStr === selectedDate;
    
    const plans = appData.plans.filter(p => p.date === dateStr);
    const completed = appData.completedRecords.filter(r => r.date === dateStr);
    
    const dayEl = document.createElement('div');
    dayEl.className = `calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`;
    dayEl.innerHTML = `
      <div class="day-name">${dayNames[i]}</div>
      <div class="day-number">${date.getDate()}</div>
      <div class="day-indicators">
        ${plans.length > 0 ? `<span class="indicator-plan">${plans.length}个计划</span>` : ''}
        ${completed.length > 0 ? `<span class="indicator-completed">${completed.length}条完成</span>` : ''}
      </div>
    `;
    dayEl.onclick = () => {
      selectedDate = dateStr;
      renderCalendar();
      updateDayDetail();
    };
    calendarEl.appendChild(dayEl);
  }
}

function updateDayDetail() {
  const titleEl = document.getElementById('selected-day-title');
  const planTasksEl = document.getElementById('day-plan-tasks');
  const completedTasksEl = document.getElementById('day-completed-tasks');
  const addRecordBtn = document.getElementById('add-record');
  const recordContent = document.getElementById('record-content');
  const recordSubject = document.getElementById('record-subject');
  
  const d = new Date(selectedDate);
  const today = formatDate(new Date());
  const isFutureDate = selectedDate > today;
  
  titleEl.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  
  if (isFutureDate) {
    addRecordBtn.disabled = true;
    addRecordBtn.style.opacity = '0.5';
    addRecordBtn.textContent = '不能为未来添加记录';
    recordContent.disabled = true;
    recordSubject.disabled = true;
  } else {
    addRecordBtn.disabled = false;
    addRecordBtn.style.opacity = '1';
    addRecordBtn.textContent = '添加记录';
    recordContent.disabled = false;
    recordSubject.disabled = false;
  }
  
  const plans = appData.plans.filter(p => p.date === selectedDate);
  planTasksEl.innerHTML = plans.length ? plans.map(p => `
    <div class="task-item plan">
      <div>
        <div class="task-subject">${getSubjectName(p.subjectId)}</div>
        <div>${p.content}</div>
      </div>
      <button class="btn btn-sm btn-danger" onclick="deletePlan('${p.id}')">删除</button>
    </div>
  `).join('') : '<div style="color:#94a3b8">暂无计划</div>';
  
  const completed = appData.completedRecords.filter(r => r.date === selectedDate);
  completedTasksEl.innerHTML = completed.length ? completed.map(r => `
    <div class="task-item completed">
      <div>
        <div class="task-subject">${getSubjectName(r.subjectId)}</div>
        <div>${r.content}</div>
      </div>
      <button class="btn btn-sm btn-danger" onclick="deleteCompletedRecord('${r.id}')">删除</button>
    </div>
  `).join('') : '<div style="color:#94a3b8">暂无完成记录</div>';
}

function getSubjectName(subjectId) {
  const subject = appData.subjects.find(s => s.id === subjectId);
  return subject ? subject.name : '未分类';
}

function updateSubjectOptions() {
  const select = document.getElementById('record-subject');
  select.innerHTML = '<option value="">选择科目</option>' + 
    appData.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
}

function renderSubjects() {
  const container = document.getElementById('subjects-list');
  const colors = ['#667eea', '#764ba2', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#ec4899'];
  
  container.innerHTML = appData.subjects.length ? appData.subjects.map((s, i) => `
    <div class="card">
      <div class="card-header">
        <span class="card-title">
          <span class="subject-color" style="background:${colors[i % colors.length]}"></span>
          ${s.name}
        </span>
        <div class="card-actions">
          <button onclick="editSubject('${s.id}')">✏️</button>
          <button onclick="deleteSubject('${s.id}')">🗑️</button>
        </div>
      </div>
      <div class="card-meta">${s.description || '暂无描述'}</div>
      <div class="card-meta">已完成：${appData.completedRecords.filter(r => r.subjectId === s.id).length}条记录</div>
    </div>
  `).join('') : '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8">暂无科目，点击上方按钮添加</div>';
}

function renderTasks() {
  const container = document.getElementById('tasks-list');
  
  container.innerHTML = appData.tasks.length ? appData.tasks.map(t => `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${t.title}</span>
        <div class="card-actions">
          <button onclick="editTask('${t.id}')">✏️</button>
          <button onclick="deleteTask('${t.id}')">🗑️</button>
        </div>
      </div>
      <div class="card-meta">科目：${getSubjectName(t.subjectId)}</div>
      <div class="card-meta">目标：${t.target}题 | 已完成：${t.completed}题</div>
      <div class="card-progress">
        <div class="card-progress-bar" style="width:${Math.min(100, (t.completed / t.target) * 100)}%"></div>
      </div>
    </div>
  `).join('') : '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8">暂无刷题任务</div>';
}

function renderPlans() {
  const container = document.getElementById('plans-list');
  
  container.innerHTML = appData.plans.length ? appData.plans.map(p => `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${p.content}</span>
        <div class="card-actions">
          <button onclick="editPlan('${p.id}')">✏️</button>
          <button onclick="deletePlan('${p.id}')">🗑️</button>
        </div>
      </div>
      <div class="card-meta">日期：${p.date}</div>
      <div class="card-meta">科目：${getSubjectName(p.subjectId)}</div>
    </div>
  `).join('') : '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8">暂无复习计划</div>';
}

function renderPlanGroups() {
  const container = document.getElementById('groups-list');
  
  container.innerHTML = appData.planGroups.length ? appData.planGroups.map(g => `
    <div class="card">
      <div class="card-header">
        <span class="card-title">${g.name}</span>
        <div class="card-actions">
          <button onclick="applyPlanGroup('${g.id}')">📋</button>
          <button onclick="deletePlanGroup('${g.id}')">🗑️</button>
        </div>
      </div>
      <div class="card-meta">包含${g.plans.length}个计划模板</div>
      <div class="card-meta">重复：${g.repeat === 'daily' ? '每日' : g.repeat === 'weekly' ? '每周' : '不重复'}</div>
      <div style="margin-top:12px">${g.plans.map(p => `<span style="display:inline-block;background:#f1f5f9;padding:4px 8px;border-radius:4px;margin:2px;font-size:12px">${p.content}</span>`).join('')}</div>
    </div>
  `).join('') : '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8">暂无计划组</div>';
}

function renderSettings() {
  if (appData.settings.examDate) {
    document.getElementById('setting-exam-date').value = appData.settings.examDate;
  }
  document.getElementById('setting-reminder-time').value = appData.settings.dailyReminderTime;
  document.getElementById('setting-weekly-reminder').checked = appData.settings.weeklyReminderEnabled;
}

function openModal(title, content) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = content;
  document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

function openAddSubjectModal() {
  openModal('添加科目', `
    <div class="modal-form">
      <div class="form-group">
        <label>科目名称</label>
        <input type="text" id="modal-subject-name" class="input" placeholder="如：高等数学">
      </div>
      <div class="form-group">
        <label>描述</label>
        <input type="text" id="modal-subject-desc" class="input" placeholder="简要描述">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="addSubject()">确认添加</button>
      </div>
    </div>
  `);
}

function addSubject() {
  const name = document.getElementById('modal-subject-name').value;
  const description = document.getElementById('modal-subject-desc').value;
  if (!name) return;
  
  appData.subjects.push({ id: generateId(), name, description });
  saveData();
  renderSubjects();
  updateSubjectOptions();
  closeModal();
}

function editSubject(id) {
  const subject = appData.subjects.find(s => s.id === id);
  openModal('编辑科目', `
    <div class="modal-form">
      <div class="form-group">
        <label>科目名称</label>
        <input type="text" id="modal-subject-name" class="input" value="${subject.name}">
      </div>
      <div class="form-group">
        <label>描述</label>
        <input type="text" id="modal-subject-desc" class="input" value="${subject.description || ''}">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="saveSubject('${id}')">保存</button>
      </div>
    </div>
  `);
}

function saveSubject(id) {
  const subject = appData.subjects.find(s => s.id === id);
  subject.name = document.getElementById('modal-subject-name').value;
  subject.description = document.getElementById('modal-subject-desc').value;
  saveData();
  renderSubjects();
  updateSubjectOptions();
  closeModal();
}

function deleteSubject(id) {
  appData.subjects = appData.subjects.filter(s => s.id !== id);
  saveData();
  renderSubjects();
  updateSubjectOptions();
}

function openAddTaskModal() {
  openModal('添加刷题任务', `
    <div class="modal-form">
      <div class="form-group">
        <label>任务标题</label>
        <input type="text" id="modal-task-title" class="input" placeholder="如：高数选择题训练">
      </div>
      <div class="form-group">
        <label>科目</label>
        <select id="modal-task-subject" class="input">
          <option value="">选择科目</option>
          ${appData.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>目标题数</label>
        <input type="number" id="modal-task-target" class="input" value="100">
      </div>
      <div class="form-group">
        <label>已完成题数</label>
        <input type="number" id="modal-task-completed" class="input" value="0">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="addTask()">确认添加</button>
      </div>
    </div>
  `);
}

function addTask() {
  const task = {
    id: generateId(),
    title: document.getElementById('modal-task-title').value,
    subjectId: document.getElementById('modal-task-subject').value,
    target: parseInt(document.getElementById('modal-task-target').value),
    completed: parseInt(document.getElementById('modal-task-completed').value)
  };
  appData.tasks.push(task);
  saveData();
  renderTasks();
  closeModal();
}

function editTask(id) {
  const task = appData.tasks.find(t => t.id === id);
  openModal('编辑刷题任务', `
    <div class="modal-form">
      <div class="form-group">
        <label>任务标题</label>
        <input type="text" id="modal-task-title" class="input" value="${task.title}">
      </div>
      <div class="form-group">
        <label>科目</label>
        <select id="modal-task-subject" class="input">
          <option value="">选择科目</option>
          ${appData.subjects.map(s => `<option value="${s.id}" ${s.id === task.subjectId ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>目标题数</label>
        <input type="number" id="modal-task-target" class="input" value="${task.target}">
      </div>
      <div class="form-group">
        <label>已完成题数</label>
        <input type="number" id="modal-task-completed" class="input" value="${task.completed}">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="saveTask('${id}')">保存</button>
      </div>
    </div>
  `);
}

function saveTask(id) {
  const task = appData.tasks.find(t => t.id === id);
  task.title = document.getElementById('modal-task-title').value;
  task.subjectId = document.getElementById('modal-task-subject').value;
  task.target = parseInt(document.getElementById('modal-task-target').value);
  task.completed = parseInt(document.getElementById('modal-task-completed').value);
  saveData();
  renderTasks();
  closeModal();
}

function deleteTask(id) {
  appData.tasks = appData.tasks.filter(t => t.id !== id);
  saveData();
  renderTasks();
}

function openAddPlanModal() {
  openModal('添加复习计划', `
    <div class="modal-form">
      <div class="form-group">
        <label>日期</label>
        <input type="date" id="modal-plan-date" class="input" value="${selectedDate}">
      </div>
      <div class="form-group">
        <label>科目</label>
        <select id="modal-plan-subject" class="input">
          <option value="">选择科目</option>
          ${appData.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>计划内容</label>
        <input type="text" id="modal-plan-content" class="input" placeholder="如：复习第3章">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="addPlan()">确认添加</button>
      </div>
    </div>
  `);
}

function addPlan() {
  const plan = {
    id: generateId(),
    date: document.getElementById('modal-plan-date').value,
    subjectId: document.getElementById('modal-plan-subject').value,
    content: document.getElementById('modal-plan-content').value
  };
  appData.plans.push(plan);
  saveData();
  renderPlans();
  renderCalendar();
  updateDayDetail();
  closeModal();
}

function editPlan(id) {
  const plan = appData.plans.find(p => p.id === id);
  openModal('编辑复习计划', `
    <div class="modal-form">
      <div class="form-group">
        <label>日期</label>
        <input type="date" id="modal-plan-date" class="input" value="${plan.date}">
      </div>
      <div class="form-group">
        <label>科目</label>
        <select id="modal-plan-subject" class="input">
          ${appData.subjects.map(s => `<option value="${s.id}" ${s.id === plan.subjectId ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>计划内容</label>
        <input type="text" id="modal-plan-content" class="input" value="${plan.content}">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="savePlan('${id}')">保存</button>
      </div>
    </div>
  `);
}

function savePlan(id) {
  const plan = appData.plans.find(p => p.id === id);
  plan.date = document.getElementById('modal-plan-date').value;
  plan.subjectId = document.getElementById('modal-plan-subject').value;
  plan.content = document.getElementById('modal-plan-content').value;
  saveData();
  renderPlans();
  renderCalendar();
  updateDayDetail();
  closeModal();
}

function deletePlan(id) {
  appData.plans = appData.plans.filter(p => p.id !== id);
  saveData();
  renderPlans();
  renderCalendar();
  updateDayDetail();
}

function openAddPlanGroupModal() {
  const existingDates = [...new Set(appData.plans.map(p => p.date))].sort();
  openModal('创建计划组', `
    <div class="modal-form">
      <div class="form-group">
        <label>计划组名称</label>
        <input type="text" id="modal-group-name" class="input" placeholder="如：每周固定复习计划">
      </div>
      <div class="form-group">
        <label>从已有日期复制计划</label>
        <select id="modal-group-copy-date" class="input" onchange="copyPlansFromDate()">
          <option value="">选择日期（快速填充）</option>
          ${existingDates.map(d => `<option value="${d}">${d}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>重复方式</label>
        <select id="modal-group-repeat" class="input">
          <option value="none">不重复</option>
          <option value="daily">每日重复</option>
          <option value="weekly">每周重复</option>
        </select>
      </div>
      <div class="form-group">
        <label>计划模板（每行一个计划）</label>
        <textarea id="modal-group-plans" class="input" rows="6" placeholder="复习数学第1章&#10;复习英语单词..."></textarea>
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="addPlanGroup()">确认创建</button>
      </div>
    </div>
  `);
}

function copyPlansFromDate() {
  const date = document.getElementById('modal-group-copy-date').value;
  if (date) {
    const dayPlans = appData.plans.filter(p => p.date === date).map(p => p.content);
    document.getElementById('modal-group-plans').value = dayPlans.join('\n');
  }
}

function addPlanGroup() {
  const plansText = document.getElementById('modal-group-plans').value;
  const plans = plansText.split('\n').filter(p => p.trim()).map(p => ({ content: p.trim(), subjectId: '' }));
  
  appData.planGroups.push({
    id: generateId(),
    name: document.getElementById('modal-group-name').value,
    repeat: document.getElementById('modal-group-repeat').value,
    plans
  });
  saveData();
  renderPlanGroups();
  closeModal();
}

function applyPlanGroup(id) {
  const group = appData.planGroups.find(g => g.id === id);
  group.plans.forEach(p => {
    appData.plans.push({
      id: generateId(),
      date: selectedDate,
      subjectId: p.subjectId,
      content: p.content
    });
  });
  saveData();
  renderPlans();
  renderCalendar();
  updateDayDetail();
  showNotification('计划已应用', `成功应用"${group.name}"到当前日期`);
}

function deletePlanGroup(id) {
  appData.planGroups = appData.planGroups.filter(g => g.id !== id);
  saveData();
  renderPlanGroups();
}

function addCompletedRecord() {
  const today = formatDate(new Date());
  if (selectedDate > today) {
    showNotification('无法添加', '不能为未来日期添加完成记录');
    return;
  }
  
  const subjectId = document.getElementById('record-subject').value;
  const content = document.getElementById('record-content').value;
  if (!content) return;
  
  appData.completedRecords.push({
    id: generateId(),
    date: selectedDate,
    subjectId,
    content
  });
  saveData();
  document.getElementById('record-content').value = '';
  renderCalendar();
  updateDayDetail();
  showNotification('记录已添加', '复习完成记录已保存');
}

function deleteCompletedRecord(id) {
  appData.completedRecords = appData.completedRecords.filter(r => r.id !== id);
  saveData();
  renderCalendar();
  updateDayDetail();
}

function saveSettings() {
  const examDateValue = document.getElementById('setting-exam-date').value;
  if (examDateValue) {
    appData.settings.examDate = examDateValue;
  }
  appData.settings.dailyReminderTime = document.getElementById('setting-reminder-time').value;
  appData.settings.weeklyReminderEnabled = document.getElementById('setting-weekly-reminder').checked;
  saveData();
  renderSettings();
  renderCountdown();
  showNotification('设置已保存', '系统设置已更新');
}

function openExamDateModal() {
  openModal('设置期末考试日期', `
    <div class="modal-form">
      <div class="form-group">
        <label>考试日期</label>
        <input type="date" id="modal-exam-date" class="input" value="${appData.settings.examDate || ''}">
      </div>
      <div class="modal-actions">
        <button class="btn" onclick="closeModal()">取消</button>
        <button class="btn btn-primary" onclick="setExamDate()">保存</button>
      </div>
    </div>
  `);
}

function setExamDate() {
  appData.settings.examDate = document.getElementById('modal-exam-date').value;
  saveData();
  renderCountdown();
  closeModal();
}

function checkReminders() {
  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  
  if (currentTime === appData.settings.dailyReminderTime && !localStorage.getItem('dailyReminded_' + formatDate(now))) {
    localStorage.setItem('dailyReminded_' + formatDate(now), 'true');
    showNotification('每日复习提醒', '记得记录今天的复习完成情况哦！');
  }
  
  if (appData.settings.weeklyReminderEnabled && now.getDay() === 0 && now.getHours() === 20) {
    if (!localStorage.getItem('weeklyReminded_' + formatDate(now))) {
      localStorage.setItem('weeklyReminded_' + formatDate(now), 'true');
      showNotification('周计划提醒', '新的一周即将开始，记得创建下周的复习计划！');
    }
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    };
  });
  
  document.getElementById('prev-week').onclick = () => {
    currentWeekStart.setDate(currentWeekStart.getDate() - 7);
    renderCalendar();
  };
  
  document.getElementById('next-week').onclick = () => {
    currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    renderCalendar();
  };
  
  document.getElementById('today-btn').onclick = () => {
    currentWeekStart = getStartOfWeek(new Date());
    selectedDate = formatDate(new Date());
    renderCalendar();
    updateDayDetail();
  };
  
  document.getElementById('add-subject').onclick = openAddSubjectModal;
  document.getElementById('add-task').onclick = openAddTaskModal;
  document.getElementById('add-plan').onclick = openAddPlanModal;
  document.getElementById('add-plan-group').onclick = openAddPlanGroupModal;
  document.getElementById('add-record').onclick = addCompletedRecord;
  document.getElementById('save-settings').onclick = saveSettings;
  document.getElementById('set-exam-date').onclick = openExamDateModal;
  document.querySelector('.modal-close').onclick = closeModal;
  document.getElementById('modal-overlay').onclick = (e) => {
    if (e.target.id === 'modal-overlay') closeModal();
  };
  
  setInterval(checkReminders, 60000);
  checkReminders();
});
