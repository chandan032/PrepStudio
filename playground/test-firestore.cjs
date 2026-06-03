"use strict";
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const fs = require('fs');

async function test() {
  try {
    const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
    const app = initializeApp(config);
    const db = getFirestore(app, config.firestoreDatabaseId); // use database ID if needed
    const auth = getAuth(app);

    // We can't auth easily without the user's password, but the user is already logged in on client.
    console.log("Database ID:", config.firestoreDatabaseId);
    
  } catch(e) {
    console.error(e);
  }
}
test();
