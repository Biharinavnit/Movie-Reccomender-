const admin = require("firebase-admin");
const serviceAccount = require("./movie-recommender-d0f2f-firebase-adminsdk-fbsvc-1ea861ec52.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
module.exports = db;
