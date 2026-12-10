importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js", "firebase-config.js");
firebase.initializeApp(CONFIG.firebase);
firebase.messaging().onBackgroundMessage(p =>
  self.registration.showNotification(p.data.title, { body: p.data.body, icon: "icon-192.png" }));
