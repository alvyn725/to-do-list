const taskListElement = document.querySelector('.js-task-list');
const addButtonElement = document.querySelector('.js-add-button');

const taskNameInputElement = document.querySelector('.js-task-name-input');
const statusInputElement = document.querySelector('.js-status-input');
const subjectInputElement = document.querySelector('.js-subject-input');
const dueDateInputElement = document.querySelector('.js-due-date-input');
const doDateInputElement = document.querySelector('.js-do-date-input');
const notesInputElement = document.querySelector('.js-notes-input');

const todoListButtonElement = document.querySelector('.js-to-do-button');
const pomodoroTimerButtonElement = document.querySelector('.js-pomodoro-timer-button');
const leaderboardButtonElement = document.querySelector('.js-leaderboard-button');

const taskListPageElement = document.querySelector('.task-list-area');
const pomodoroPageElement = document.querySelector('.pomodoro-timer-page');
const leaderboardPageElement = document.querySelector('.leaderboard-page');

const googleSigninMobileElement = document.querySelector('.js-google-button')
const googleSigninDesktopElement = document.querySelector('.js-google-button')


const apiBase = '';
let isSignedIn = false;

let taskListRaw = [];
let appDataRaw = {};

let taskList = [];
let appData = {};

async function getTasks() {
  try {
    const res = await fetch('/app/todos', {
      method: "GET",
      credentials: "include"
    })
    
    if (!res.ok) {
      throw new Error (`Error: ${res.status}`)
    }

    const data = await res.json();
    taskListRaw = data.tasks;
    if (!Array.isArray(taskListRaw)) {
      throw new Error ('Server sent malformed data')
    }
    taskList = taskListRaw
    return true;
  } catch (err) {
    try {
      taskListRaw = JSON.parse(localStorage.getItem('taskList'));
      if (!taskListRaw) {
        throw new Error ('No such item in localStorage')
      } else if (!Array.isArray(taskListRaw)) {
        throw new Error ('localStorage copy malformed')
      } else {
        for (let i = taskListRaw.length - 1; i >= 0; i--) {
          const value = taskListRaw[i];
          if (
            !value ||
            !inputCheckStrings(value.name) ||
            !inputCheckDropdown(statusInputElement, value.status) ||
            !inputCheckDropdown(subjectInputElement, value.subject) ||
            !inputCheckDates(value.dueDate) ||
            !inputCheckDates(value.doDate) ||
            !inputCheckStrings(value.notes, false)
          ) {
            taskListRaw.splice(i, 1);
          }
        }
        taskList = taskListRaw
        return true
      }
    } catch (err) {
      console.log("Failed to load tasks from server and localStorage:", err);
      taskList = []
      return true
    }
  }
}

async function getAppdata() {
  const defaultAppData = {
    theme: 1,
    coins: 0,
    username: 'user',
    userPicture: 'defaultGuestPic.jpg',
    lastPage: 1
  };
  
  
  function validateAndSetAppData(raw) {
    if (!raw.userPicture) raw.userPicture = 'defaultGuestPic.jpg'

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      appData = defaultAppData
      return false;
    }
  
    let isValid = true;
    if (raw.theme !== 1 && raw.theme !== 0) isValid = false;
    if (typeof raw.coins !== 'number' || Number.isNaN(raw.coins)) isValid = false;
    if (typeof raw.username !== 'string' && typeof raw.username !== 'number') isValid = false;
    if (typeof raw.userPicture !== 'string' || !raw.userPicture) isValid = false;
    if (raw.lastPage !== 1 && raw.lastPage !== 2 && raw.lastPage !== 3) isValid = false;
    if (isValid) {
      appData = raw;
      return true;
    } else {
      appData = defaultAppData;
      return false;
    }
  }

  try {
    const res = await fetch('/app/profile', {
      method: "GET",
      credentials: "include"
    });
    if (res.status === 401) {
      return false
    }

    if (!res.ok) {
      throw new Error(`Error: ${res.status}`);
    }

    const data = await res.json();
    appDataRaw = data.appData;
    validateAndSetAppData(appDataRaw);
    return true; // Signed in (server succeeded)
  } catch (err) {
    try {
      appDataRaw = JSON.parse(localStorage.getItem('appData'));
      const appDataValid = validateAndSetAppData(appDataRaw?.appData ?? appDataRaw);
      if (!appDataValid) throw new Error(`Error: localStorage error`);
      return false
    } catch (storageErr) {
      console.log("Failed to load appData from server and localStorage:", storageErr);
      appData = defaultAppData;
      return false; // Offline / signed out
    }
  }
}


async function init() {
  isSignedIn = await getAppdata();
  if (isSignedIn === true && appData.guestSecret) {isSignedIn = false}

  if (isSignedIn) {
    googleSigninMobileElement.classList.add('hidden');
    googleSigninDesktopElement.classList.add('hidden');
    document.querySelector('.js-unsaved-mobile').classList.add('hidden');
    document.querySelector('.js-unsaved-desktop').classList.add('hidden');
  } else {
    googleSigninMobileElement.classList.remove('hidden');
    googleSigninDesktopElement.classList.remove('hidden');
    document.querySelector('.js-unsaved-mobile').classList.remove('hidden');
    document.querySelector('.js-unsaved-desktop').classList.remove('hidden');
    let guestSecret = localStorage.getItem('guestSecret');
    if (!guestSecret) guestSecret = null
    const res = await fetch('/auth/guest', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      credentials: 'include',
      body: JSON.stringify({'guestSecret': guestSecret })
    })

    if (!res.ok) return false
    const data = await res.json()
    guestSecret = data.guestSecret;
    localStorage.setItem('guestSecret', guestSecret)
  }

  await getTasks();
  await getAppdata()
  updateLocalStorage();
  updateSidebar();
  activePageRender(appData.lastPage);
  renderToDoList();
}

function updateLocalStorage() {
  localStorage.setItem('taskList', JSON.stringify(taskList));
  localStorage.setItem('appData', JSON.stringify(appData));
}

init()

function activePageRender(activePage) {
  if (activePage === 1) {
    todoListButtonElement.classList.add('active-tab');
    pomodoroTimerButtonElement.classList.remove('active-tab');
    leaderboardButtonElement.classList.remove('active-tab');

    taskListPageElement.classList.remove('hidden');
    pomodoroPageElement.classList.add('hidden');
    leaderboardPageElement.classList.add('hidden');

    appData.lastPage = 1;
  }

  if (activePage === 2) {
    todoListButtonElement.classList.remove('active-tab');
    pomodoroTimerButtonElement.classList.add('active-tab')
    leaderboardButtonElement.classList.remove('active-tab');

    taskListPageElement.classList.add('hidden');
    pomodoroPageElement.classList.remove('hidden');
    leaderboardPageElement.classList.add('hidden');

    appData.lastPage = 2;
  }

  if (activePage === 3) {
    todoListButtonElement.classList.remove('active-tab');
    pomodoroTimerButtonElement.classList.remove('active-tab');
    leaderboardButtonElement.classList.add('active-tab');

    taskListPageElement.classList.add('hidden');
    pomodoroPageElement.classList.add('hidden');
    leaderboardPageElement.classList.remove('hidden');

    appData.lastPage = 3;
  }
  localStorage.setItem('appData', JSON.stringify(appData));
}

function updateSidebar() {
  const coinsCountElement = document.querySelector('.js-coin-count');
  const profileImageElement = document.querySelector('.js-user-profile-picture');
  const usernameElement = document.querySelector('.js-username');

  coinsCountElement.textContent = `${appData.coins} coins`
  profileImageElement.setAttribute('src', appData.userPicture);
  usernameElement.textContent = appData.username
}

async function googleSignin(response) {
  const token = response.credential;
  const body = JSON.stringify({token: token});
  const res = 
  await fetch(apiBase + '/auth/googleToken', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    credentials: 'include',
    body: body
  })
  if (!res.ok) return;
  let data = await res.json()
  await init();
}

function getOffsetDateString(daysOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const formatted = `${year}-${month}-${day}`;
  return inputCheckDates(formatted) ? formatted : '';
}

async function addTask(payload) {
  const res = await fetch(apiBase + "/app/todos", {
    method: 'POST',
    headers: {"Content-Type": "application/json"},
    credentials: "include",
    body: JSON.stringify({task: payload})
  })
  if (!res.ok) return;
  const data = await res.json();
  const taskAdded = data?.task ?? data;
  taskList.push(taskAdded);
  updateLocalStorage();
  renderToDoList();
}

function renderToDoList() {
  let taskListHTML = '';
  reorderTaskList()
  taskList.forEach((value, index) => {
    const taskName = replaceSymbolsHTMLEntities(value.name);
    const doDate = replaceSymbolsHTMLEntities(value.doDate);
    const dueDate = replaceSymbolsHTMLEntities(value.dueDate);
    const rawNotes = value.notes === 'Add notes...' ? '' : (value.notes || '');
    const notes = replaceSymbolsHTMLEntities(rawNotes);
    const urgency = getUrgency(index).name;

    taskListHTML += `
      <div class="task-card">
        <div class="first-row">
          <textarea class="update task-name-update js-text-update" data-field="name" data-index="${index}">${taskName}</textarea>

          <div class="card-column-two">
            <p class="urgency js-urgency">${urgency}</p>
            <select id="subject-${index}" class="update js-dropdown-update subject-update" data-field="subject" data-index="${index}">
              <option value="English">English</option>
              <option value="Math">Math</option>
              <option value="Science">Science</option>
              <option value="Mother Tongue">Mother Tongue</option>
            </select>
            <select class="update js-dropdown-update status-update" data-field="status" data-index="${index}">
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Complete">Complete</option>
            </select>
          </div>
        </div>

        <div class="date-row">
          <div class="date-row-section">
            <label for="do-date-${index}">Do Date</label>
            <input type="date" class="update js-date-update" data-field="doDate" value="${doDate}" data-index="${index}" id="do-date-${index}">
          </div>
          <div class="date-row-section">
            <label for="due-date-${index}">Due Date</label>
            <input type="date" class="update js-date-update" data-field="dueDate" value="${dueDate}" data-index="${index}" id="due-date-${index}">
          </div>
        </div>

        <div class="notes-section">
          <label class="label" for="notes-${index}">Notes</label>
          <div class="third-row">
            <input class="update js-text-update notes-update" data-field="notes" data-index="${index}" value="${notes}" placeholder="Add notes..." id="notes-${index}">
            <button type="button" class="js-delete-button delete-button" data-index="${index}">Delete</button>
          </div>
        </div>
      </div>
    `;
  });

  taskListElement.innerHTML = taskListHTML;
  localStorage.setItem('taskList', JSON.stringify(taskList));

  document.querySelectorAll('.js-dropdown-update').forEach((dropdownField) => {
    const index = Number(dropdownField.dataset.index);
    const field = dropdownField.dataset.field;
    dropdownField.value = taskList[index][field];
  });

  attachListeners();
}

function getUrgency(taskIndex) {
  const todayDate = getLocalOSDateString();
  const doDate = taskList[taskIndex].doDate;
  const dueDate = taskList[taskIndex].dueDate;
  const status = taskList[taskIndex].status;

  if (status === 'Complete') return {name: 'Completed', className: 'urgency-green', urgency: 7};
  if (todayDate === false) return {name: 'Date Error', className: 'urgency-red', urgency: 1};
  if (doDate === '' || dueDate === '') return {name: 'Incomplete Dates', className: 'urgency-orange', urgency: 5};
  if (doDate && dueDate && doDate > dueDate) return {name: 'Invalid Dates', className: 'urgency-red', urgency: 1};
  if (dueDate && dueDate < todayDate) return {name: 'Past Due', className: 'urgency-red', urgency: 2};
  if (dueDate && dueDate === todayDate) return {name: 'Due Today', className: 'urgency-red', urgency: 3};
  if (doDate && doDate < todayDate) return {name: 'Past To-Do Date', className: 'urgency-orange', urgency: 4};
  if (doDate && doDate === todayDate) return {name: 'Do Today', className: 'urgency-orange', urgency: 5};

  return {name: 'Upcoming', className: 'urgency-white', urgency: 6};
}

function reorderTaskList() {
  const reorderedTaskList = [];
  const priority = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
    7: []
  }
  for (let priorityLevel = 1; priorityLevel <= 7; priorityLevel++) {
    for (let i = 0; i < taskList.length; i++) {
      const urgency = getUrgency(i)
      const writeList = priority[priorityLevel]
      if (urgency.urgency === priorityLevel) {
        writeList.push(taskList[i]);
      } else {
        continue
      }
    }
    for (let i = 0; i < priority[priorityLevel].length; i++) {
      const task = priority[priorityLevel][i];
      reorderedTaskList.push(task);
    }
  }
  taskList = reorderedTaskList;
}

function attachListeners() {
  document.querySelectorAll('.js-urgency').forEach((urgencyElement) => {
    urgencyElement.className = 'js-urgency urgency';

    const text = urgencyElement.textContent;
    function addClass(className) {
      urgencyElement.classList.add(className);
    }
    if (text === 'Completed') addClass('urgency-green');
    else if (text === 'Date Error' || text === 'Invalid Dates' || text === 'Past Due' || text === 'Due Today') addClass('urgency-red');
    else if (text === 'Past To-Do Date' || text === 'Incomplete Dates' || text === 'Do Today') addClass('urgency-orange');
    else addClass('urgency-white');
  });

  document.querySelectorAll('.js-delete-button').forEach((deleteButton) => {
    const index = Number(deleteButton.dataset.index);
    deleteButton.addEventListener('click', () => {
      deleteTask(index, true);
    });
  });

  document.querySelectorAll('.js-text-update').forEach((textElement) => {
    const fieldName = textElement.dataset.field;
    const index = Number(textElement.dataset.index);

    textElement.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        textElement.blur();
      }
    });

    textElement.addEventListener('change',async () => {
      const newInput = textElement.value;
      const isRequired = fieldName === 'name';

      if (inputCheckStrings(newInput, isRequired)) {
        const serverUpdated = await updateTasks(taskList[index], fieldName, newInput)
        if (!serverUpdated) {
          return
        }
      } else {
        textElement.classList.add('invalid');
      }
    });
  });

  document.querySelectorAll('.js-date-update').forEach((dateElement) => {
    dateElement.addEventListener('change', async () => {
      const fieldName = dateElement.dataset.field;
      const index = Number(dateElement.dataset.index);
      const newInput = dateElement.value;

      if (inputCheckDates(newInput)) {
        const serverUpdated = await updateTasks(taskList[index], fieldName, newInput)
        if (!serverUpdated) {
          return
        }
      } else {
        dateElement.classList.add('invalid');
      }
    });
  });

  document.querySelectorAll('.js-dropdown-update').forEach((dropdownElement) => {
    dropdownElement.addEventListener('change', async () => {
      const fieldName = dropdownElement.dataset.field;
      const index = Number(dropdownElement.dataset.index);
      const newInput = dropdownElement.value;

      if (inputCheckDropdown(dropdownElement, newInput)) {
        const serverUpdated = await updateTasks(taskList[index], fieldName, newInput)
        if (!serverUpdated) {
          return
        }
      } else {
        dropdownElement.classList.add('invalid');
      }
    });
  });
}

async function updateTasks(task, fieldName, newVal) {
  const bodyRaw = {task: {id: task.id, name: task.name, subject: task.subject, status: task.status, doDate: task.doDate, dueDate: task.dueDate, notes: task.notes}}
  bodyRaw.task[fieldName] = newVal

  const body = JSON.stringify(bodyRaw)
  console.log(body);
  if (!task) return false;
  const res = await fetch('/app/todos', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: body
  })
  if (!res.ok) return false;

  const data = await res.json()
  const updatedTask = data.task;
  if (!updatedTask.id || updatedTask.id !== task.id) return false

  for (let i = 0; i < taskList.length; i++) {
    if (taskList[i].id === updatedTask.id) {
      taskList[i] = updatedTask;
      break;
    }
  }
  updateLocalStorage();
  renderToDoList();
  return true;
}

function inputCheckStrings(input, isRequired = true) {
  if (typeof input !== 'string') return false;
  if (input.trim() === '' && isRequired) return false;
  if (input.trim().length > 500) return false;
  return true;
}

function inputCheckDates(input) {
  if (typeof input !== 'string') return false;
  if (input.trim() === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input) || isNaN(Date.parse(input))) return false;
  return true;
}

function inputCheckDropdown(inputElementName, input) {
  const allowedOptions = [];
  for (const option of inputElementName.options) {
    allowedOptions.push(option.value);
  }
  return allowedOptions.includes(input);
}

function replaceSymbolsHTMLEntities(input) {
  return String(input)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function validateInformation() {
  let isValid = true;
  const taskName = taskNameInputElement.value.trim();
  const status = statusInputElement.value;
  const subject = subjectInputElement.value;
  const dueDate = dueDateInputElement.value;
  const doDate = doDateInputElement.value;
  const notes = notesInputElement.value.trim();

  taskNameInputElement.classList.remove('invalid');
  statusInputElement.classList.remove('invalid');
  subjectInputElement.classList.remove('invalid');
  dueDateInputElement.classList.remove('invalid');
  doDateInputElement.classList.remove('invalid');
  notesInputElement.classList.remove('invalid');

  if (!inputCheckStrings(taskName, true)) {
    taskNameInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!inputCheckDropdown(statusInputElement, status)) {
    statusInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!inputCheckDropdown(subjectInputElement, subject)) {
    subjectInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!inputCheckDates(dueDate)) {
    dueDateInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!inputCheckDates(doDate)) {
    doDateInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!inputCheckStrings(notes, false)) {
    notesInputElement.classList.add('invalid');
    isValid = false;
  }

  if (!isValid) return;
  const payload = {
    name: taskName,
    status,
    subject,
    doDate,
    dueDate,
    notes,
  };

  addTask(payload);

  taskNameInputElement.value = '';
  statusInputElement.value = 'Not Started';
  subjectInputElement.value = 'English';
  doDateInputElement.value = '';
  dueDateInputElement.value = '';
  notesInputElement.value = '';
}

async function deleteTask(index, renderUpdate) {
  const taskId = taskList[index].id
  const res = await fetch('/app/todos', {
    method: "DELETE",
    headers: {"Content-Type": "application/json"},
    credentials: 'include',
    body: JSON.stringify({taskId})
  })
  if (!res.ok) {return false}
  const resJson = await res.json()
  if (resJson.message !== 'Deleted') {
    console.log('Server failed to delete')
    return false
  } 

  for (let i = 0; i < taskList.length; i++) {
    if (taskList[i].id === taskId) {
      taskList.splice(i, 1);
      break;
    }
  }

  updateLocalStorage();
  if (renderUpdate) {
    renderToDoList();
  }
  return true
}

function getLocalOSDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const date = `${year}-${month}-${day}`;
  return inputCheckDates(date) ? date : false;
}

document.body.querySelector('.input-row').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.repeat) validateInformation();
});

addButtonElement.addEventListener('click', () => {
  validateInformation();
});

todoListButtonElement.addEventListener('click', () => {
  activePageRender(1)
});

pomodoroTimerButtonElement.addEventListener('click', () => {
  activePageRender(2)
});

leaderboardButtonElement.addEventListener('click', () => {
  activePageRender(3)
});