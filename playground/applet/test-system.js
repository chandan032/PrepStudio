const crypto = require('crypto');

const payload = {
  title: "Test",
  topic: "",
  content: "",
  drawing: undefined,
  attachments: []
};

const newDoc = {
  ...payload,
  id: crypto.randomUUID(),
  userId: "uid123",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

Object.keys(newDoc).forEach(key => newDoc[key] === undefined && delete newDoc[key]);

console.log("SystemDesign Keys:", Object.keys(newDoc));
console.log("SystemDesign Size:", Object.keys(newDoc).length);
