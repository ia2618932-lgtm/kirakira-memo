import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let roomId = params.get("room");
let unsubscribe = null;
let selectedFiles = [];
let db, auth, storage, currentUser;

const configured = firebaseConfig.apiKey !== "ここにAPI_KEY" && firebaseConfig.projectId !== "ここにPROJECT_ID";
function message(text) { $("notice").textContent = text; }
function nickname() { return $("nickname").value.trim() || "ななし"; }
function setRoomUI() {
  $("roomLabel").textContent = roomId ? `ROOM: ${roomId.slice(0, 8).toUpperCase()}…` : "まだルームに入っていません";
  $("copyLink").disabled = !roomId;
}
function escapeHTML(value="") { return value.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderMemos(items) {
  const root = $("memoList");
  if (!items.length) { root.innerHTML = '<div class="empty">✧ まだメモがないよ ✧<br>最初のメモを書いてみてね！</div>'; return; }
  root.innerHTML = items.map(item => {
    const images = (item.images || []).map(url => `<a href="${url}" target="_blank" rel="noopener"><img src="${url}" alt="添付画像"></a>`).join("");
    return `<article class="memo-card"><div class="memo-meta">✦ ${escapeHTML(item.author || "ななし")}　·　${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString("ja-JP") : "JUST NOW"}</div><h3>♡ ${escapeHTML(item.title || "無題")}</h3><p>${escapeHTML(item.body || "")}</p>${images ? `<div class="image-grid">${images}</div>` : ""}<div class="memo-actions"><button class="small-btn" data-delete="${item.id}">削除 ×</button></div></article>`;
  }).join("");
  root.querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", () => removeMemo(btn.dataset.delete)));
}
async function startRoom(id) {
  roomId = id; setRoomUI();
  if (unsubscribe) unsubscribe();
  const q = query(collection(db, "rooms", roomId, "memos"), orderBy("createdAt", "desc"));
  unsubscribe = onSnapshot(q, snap => renderMemos(snap.docs.map(d => ({id:d.id,...d.data()}))), err => message("読み込みエラー: " + err.message));
  const url = new URL(location.href); url.searchParams.set("room", roomId); history.replaceState({}, "", url);
  message("ルームに接続中！このページのURLを友達に送ってね ♡");
}
async function removeMemo(id) {
  if (!confirm("このメモを削除する？")) return;
  try { await deleteDoc(doc(db, "rooms", roomId, "memos", id)); }
  catch (e) { message("削除できませんでした: " + e.message); }
}
$("nickname").value = localStorage.getItem("kkmc-nickname") || "";
$("nickname").addEventListener("change", () => localStorage.setItem("kkmc-nickname", nickname()));
$("imageInput").addEventListener("change", e => {
  selectedFiles = [...e.target.files];
  if (selectedFiles.length > 5) { selectedFiles = selectedFiles.slice(0,5); message("画像は一度に5枚までだよ"); }
  if (selectedFiles.some(f => f.size > 5*1024*1024)) { selectedFiles = []; message("画像は1枚5MB以下にしてね"); }
  $("fileNames").textContent = selectedFiles.length ? selectedFiles.map(f=>f.name).join(", ") : "画像は最大5枚・各5MB";
  $("preview").innerHTML = "";
  selectedFiles.forEach(file => { const img=document.createElement("img"); img.src=URL.createObjectURL(file); $("preview").append(img); });
});
$("createRoom").addEventListener("click", async () => {
  if (!db) return message("Firebaseの設定がまだだよ。READMEの手順で firebase-config.js を設定してね。");
  try { const room = await addDoc(collection(db,"rooms"), {createdAt:serverTimestamp(), createdBy:currentUser.uid}); await startRoom(room.id); }
  catch(e) { message("ルームを作れませんでした: "+e.message); }
});
$("copyLink").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); message("招待リンクをコピーしたよ！友達に送ってね ♡"); }
  catch { message("URLをアドレスバーからコピーしてね: "+location.href); }
});
$("memoForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!roomId) return message("先にルームを作るか、招待リンクから参加してね！");
  if (!db) return message("Firebaseの設定がまだだよ。READMEを確認してね。");
  const title=$("memoTitle").value.trim(), body=$("memoBody").value.trim();
  if (!title && !body && !selectedFiles.length) return;
  const submit=e.submitter; submit.disabled=true; submit.textContent="UPLOADING…";
  try {
    const urls=[];
    for (const file of selectedFiles) {
      const path=`rooms/${roomId}/${Date.now()}-${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
      const fileRef=ref(storage,path); await uploadBytes(fileRef,file); urls.push(await getDownloadURL(fileRef));
    }
    await addDoc(collection(db,"rooms",roomId,"memos"), {title,body,images:urls,author:nickname(),createdAt:serverTimestamp(),createdBy:currentUser.uid});
    $("memoTitle").value=""; $("memoBody").value=""; $("imageInput").value=""; $("preview").innerHTML=""; $("fileNames").textContent="画像は最大5枚・各5MB"; selectedFiles=[];
    message("メモを投稿したよ！みんなの画面にも反映されるよ ✧");
  } catch(err) { message("投稿できませんでした: "+err.message); }
  finally { submit.disabled=false; submit.textContent="POST MEMO ✦"; }
});

setRoomUI();
if (!configured) {
  message("WELCOME! Firebase設定後に共有機能が使えるよ。README.md のセットアップ手順を見てね。");
} else {
  try {
    const app=initializeApp(firebaseConfig); auth=getAuth(app); db=getFirestore(app); storage=getStorage(app);
    const credential=await signInAnonymously(auth); currentUser=credential.user;
    if(roomId) await startRoom(roomId);
    else message("Firebaseに接続したよ！「新しいルーム」から共有スペースを作ってね。");
  } catch(e) { message("Firebase接続エラー: "+e.message+"。Authenticationの匿名ログイン設定を確認してね。"); }
}
