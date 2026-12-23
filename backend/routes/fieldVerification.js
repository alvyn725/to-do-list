/*
name String
urgency String
subject String
status String
doDate DateTime?
dueDate DateTime?
notes String?
*/

const allowedEntries = {
  taskName: {type: "string", required: true, maxLength: 300},
  urgency: {type: "dropdown", required: true, options: ["Completed", "Date Error", "Incomplete Dates", "Invalid Dates", "Past Due", "Due Today", "Past To-Do Date", "Do Today", "Upcoming"]},
  subject: {type: "string", required: true, maxLength: 50},
  status: {type: "string", required: true, maxLength: 50},
  doDate: {type: "date", required: false},
  dueDate: {type: "date", required: false},
  notes: {type: "string", required: false, maxLength: 300}
}

