const V = "https://www.gstatic.com/firebasejs/10.12.2/";
const { initializeApp } = await import(V + "firebase-app.js");
const A = await import(V + "firebase-auth.js");
const F = await import(V + "firebase-firestore.js");
const M = await import(V + "firebase-messaging.js");

const app = initializeApp(CONFIG.firebase);
const auth = A.getAuth(app), db = F.getFirestore(app);
const $ = id => document.getElementById(id);
const sw = "serviceWorker" in navigator ? await navigator.serviceWorker.register("firebase-messaging-sw.js") : null;

// campos de cada aba: [nome, rótulo, tipo]
const materia = ["materia", "Matéria", "text"];
const ABAS = {
  prova: ["Provas e trabalhos", [["tipo", "Tipo", ["Prova", "Trabalho"]], materia, ["data", "Data", "date"], ["obs", "Observações", "area"]]],
  aula: ["Horários", [["dia", "Dia", ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]], ["hora", "Horário", "time"], materia]],
  conteudo: ["Conteúdos", [materia, ["obs", "O que estudar", "area"], ["status", "Situação", ["A estudar", "Estudando", "Revisado"]]]],
  nota: ["Notas", [materia, ["desc", "Avaliação", "text"], ["valor", "Nota", "number"]]],
  falta: ["Faltas", [materia, ["data", "Data", "date"], ["qtd", "Quantas aulas", "number"]]]
};
let aba = "prova", itens = [], parar;

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const br = d => d.split("-").reverse().join("/");
const faltam = d => Math.round((new Date(d + "T00:00") - new Date().setHours(0, 0, 0, 0)) / 864e5);

function formulario() {
  $("abas").innerHTML = Object.entries(ABAS).map(([k, v]) => `<button data-aba="${k}" class="${k === aba ? "on" : ""}">${v[0]}</button>`).join("");
  $("novo").innerHTML = ABAS[aba][1].map(([n, r, t]) => `<label>${r}` + (
    Array.isArray(t) ? `<select name="${n}">${t.map(o => `<option>${o}</option>`).join("")}</select>`
    : t === "area" ? `<textarea name="${n}"></textarea>`
    : `<input name="${n}" type="${t}" ${t === "number" ? 'step="0.1" min="0"' : ""} required>`) + `</label>`).join("") + "<button>Salvar</button>";
}

function desenhar() {
  const l = itens.filter(i => i.aba === aba);
  const dias = ABAS.aula[1][0][2];
  const chave = i => aba === "aula" ? dias.indexOf(i.dia) + i.hora : i.data || i.materia;
  l.sort((a, b) => chave(a).localeCompare(chave(b)));
  $("lista").innerHTML = l.map(i => {
    let extra = "", perto = false;
    if (aba === "prova") {
      const n = faltam(i.data);
      perto = n >= 0 && n <= 3;
      extra = n < 0 ? "Já passou" : n === 0 ? "É hoje!" : n === 1 ? "É amanhã" : `Faltam ${n} dias`;
    }
    const campos = ABAS[aba][1].filter(([n]) => n !== "materia" && i[n]).map(([n, r, t]) => `${r}: ${esc(t === "date" ? br(i[n]) : i[n])}`);
    return `<div class="item ${perto ? "perto" : ""}"><div><b>${esc(i.materia)}</b><small>${campos.join("<br>")}</small><small><b>${extra}</b></small></div><button data-apagar="${i.id}">Apagar</button></div>`;
  }).join("") || "<p>Nada aqui ainda. Preencha os campos acima e toque em Salvar.</p>";

  const soma = {};
  if (aba === "nota" || aba === "falta") l.forEach(i => (soma[i.materia.trim()] ||= []).push(Number(aba === "nota" ? i.valor : i.qtd)));
  $("resumo").hidden = !Object.keys(soma).length;
  $("resumo").innerHTML = Object.entries(soma).map(([m, v]) => {
    const t = v.reduce((a, b) => a + b, 0);
    return `<div>${esc(m)}: <b>${aba === "nota" ? "média " + (t / v.length).toFixed(1) : t + " falta(s)"}</b></div>`;
  }).join("");
}

$("abas").onclick = e => { if (e.target.dataset.aba) { aba = e.target.dataset.aba; formulario(); desenhar(); } };
$("novo").onsubmit = e => {
  e.preventDefault();
  F.addDoc(F.collection(db, "itens"), { aba, ...Object.fromEntries(new FormData(e.target)) }).catch(err => alert("Não salvou: " + err.message));
  e.target.reset();
};
$("lista").onclick = e => { const id = e.target.dataset.apagar; if (id && confirm("Apagar este item?")) F.deleteDoc(F.doc(db, "itens", id)); };
$("login").onsubmit = e => {
  e.preventDefault();
  A.signInWithEmailAndPassword(auth, $("email").value, $("senha").value).catch(() => $("erro").textContent = "E-mail ou senha incorretos.");
};
$("sair").onclick = () => A.signOut(auth);

$("avisar").onclick = async () => {
  try {
    if (await Notification.requestPermission() !== "granted") return alert("Permita as notificações nas configurações do celular.");
    const msg = M.getMessaging(app);
    const token = await M.getToken(msg, { vapidKey: CONFIG.vapidKey, serviceWorkerRegistration: sw });
    await F.setDoc(F.doc(db, "tokens", token), { email: auth.currentUser.email });
    M.onMessage(msg, p => sw.showNotification(p.data.title, { body: p.data.body, icon: "icon-192.png" }));
    alert("Avisos ativados neste aparelho.");
  } catch (e) { alert("Não foi possível ativar (no iPhone, instale o app na tela de início primeiro). " + e.message); }
};

A.onAuthStateChanged(auth, u => {
  $("login").hidden = !!u; $("app").hidden = $("topo").hidden = !u;
  parar?.(); itens = [];
  if (!u) return;
  formulario();
  parar = F.onSnapshot(F.collection(db, "itens"), s => { itens = s.docs.map(d => ({ id: d.id, ...d.data() })); desenhar(); },
    () => $("lista").textContent = "Sem acesso. Confira os e-mails nas regras do Firestore.");
});
