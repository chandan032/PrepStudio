const crypto = require('crypto');

const uuid = crypto.randomUUID();
console.log("UUID valid:", /^[a-zA-Z0-9_\-]+$/.test(uuid));

const qData = {
  title: "Test Question",
  description: "",
  url: "",
  difficulty: "MEDIUM",
  topicIds: [],
  companies: [],
  testCases: [],
  status: "PENDING",
  sheetId: undefined
};

const newDoc = {
  ...qData,
  id: uuid,
  userId: "uid123",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

Object.keys(newDoc).forEach(key => newDoc[key] === undefined && delete newDoc[key]);

console.log("Keys:", Object.keys(newDoc));
console.log("Size:", Object.keys(newDoc).length);
