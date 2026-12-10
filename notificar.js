const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_KEY)) });
const db = admin.firestore();

(async () => {
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Campo_Grande" });
  const tokens = (await db.collection("tokens").get()).docs.map(d => d.id);
  if (!tokens.length) return console.log("Nenhum aparelho com avisos ativados.");
  for (const doc of (await db.collection("itens").where("aba", "==", "prova").get()).docs) {
    const p = doc.data();
    const n = Math.round((Date.parse(p.data) - Date.parse(hoje)) / 864e5);
    if (![0, 1, 3].includes(n)) continue;
    const quando = n === 0 ? "é hoje" : n === 1 ? "é amanhã" : "é daqui a 3 dias";
    const r = await admin.messaging().sendEachForMulticast({
      tokens, data: { title: `${p.tipo} de ${p.materia}`, body: `${p.tipo} ${quando}.` },
      webpush: { headers: { Urgency: "high" } }
    });
    console.log(`Enviados: ${r.successCount}, falhas: ${r.failureCount}`);
    await Promise.all(r.responses.map((x, i) =>
      x.error?.code === "messaging/registration-token-not-registered" && db.collection("tokens").doc(tokens[i]).delete()));
  }
})().catch(e => { console.error(e); process.exit(1); });
