  import { initializeApp } from "firebase/app";
  import { getFirestore, collection, addDoc, doc, setDoc, updateDoc, getDocs, deleteDoc, serverTimestamp }
    from "firebase/firestore";
  import {
    getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
    signOut, sendPasswordResetEmail
  } from "firebase/auth";

  // These values identify the project; they are not secrets, and every Firebase web
  // app ships them. What protects the data is firestore.rules plus, in the Google
  // Cloud console, restricting this key to our own domains.
  const env = import.meta.env;
  const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyBxO9Be3Gln4k6RMnFNMM8JCLwBKa_v9ZQ",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "mitra-chat-fdc4a.firebaseapp.com",
    projectId: env.VITE_FIREBASE_PROJECT_ID || "mitra-chat-fdc4a",
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "mitra-chat-fdc4a.firebasestorage.app",
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1095624201719",
    appId: env.VITE_FIREBASE_APP_ID || "1:1095624201719:web:f6bbec13ca14fdf4194af2"
  };

  window.__mitraEvent = function(){};
  {
    try {
      const app = initializeApp(firebaseConfig);
      const db  = getFirestore(app);
      const auth = getAuth(app);

      window.__mitraEvent = async function(payload){
        try { await addDoc(collection(db, "mitra_events"), Object.assign({}, payload, { _ts: serverTimestamp() })); }
        catch(e){ }
      };

      function friendly(err){
        const c = (err && err.code) || "";
        const map = {
          "auth/email-already-in-use": "That email's already registered — try logging in instead.",
          "auth/invalid-email": "That doesn't look like a valid email.",
          "auth/weak-password": "Password should be at least 6 characters.",
          "auth/user-not-found": "Email or password is incorrect.",
          "auth/wrong-password": "Email or password is incorrect.",
          "auth/invalid-credential": "Email or password is incorrect.",
          "auth/network-request-failed": "You seem to be offline. Check your connection and try again.",
          "auth/too-many-requests": "Too many attempts — try again in a bit.",
        };
        return map[c] || "Something went wrong. Try again?";
      }

      window.__mitraOnAuthChange = function(cb){ onAuthStateChanged(auth, (user) => cb(user ? { uid: user.uid, email: user.email } : null)); };
      window.__mitraSignUp = async function(email, password){
        try { const cred = await createUserWithEmailAndPassword(auth, email, password); return { ok:true, uid: cred.user.uid }; }
        catch(e){ return { ok:false, error: friendly(e) }; }
      };
      window.__mitraLogIn = async function(email, password){
        try { const cred = await signInWithEmailAndPassword(auth, email, password); return { ok:true, uid: cred.user.uid }; }
        catch(e){ return { ok:false, error: friendly(e) }; }
      };
      window.__mitraLogOut = async function(){ try { await signOut(auth); return { ok:true }; } catch(e){ return { ok:false, error: friendly(e) }; } };
      window.__mitraGetIdToken = async function(forceRefresh){
        const user = auth.currentUser;
        if (!user) return null;
        try { return await user.getIdToken(!!forceRefresh); } catch(e){ return null; }
      };
      window.__mitraResetPassword = async function(email){
        try { await sendPasswordResetEmail(auth, email); return { ok:true }; }
        catch(e){
          // Don't reveal whether an address has an account.
          if (e && e.code === "auth/user-not-found") return { ok:true };
          return { ok:false, error: friendly(e) };
        }
      };

      // null means "couldn't load", which must not look like "has no chats".
      window.__mitraLoadChats = async function(uid){
        try {
          const snap = await getDocs(collection(db, "users", uid, "chats"));
          const out = {};
          snap.forEach((d) => { out[d.id] = d.data(); });
          return out;
        } catch(e){ console.error("Mitra: loadChats failed", e); return null; }
      };
      window.__mitraSaveChat = async function(uid, chatId, chatData){
        try { await setDoc(doc(db, "users", uid, "chats", chatId), chatData); return true; }
        catch(e){ console.error("Mitra: saveChat failed", e); return false; }
      };
      window.__mitraClearTitle = async function(uid, chatId){
        try { await updateDoc(doc(db, "users", uid, "chats", chatId), { title: "" }); } catch(e){ }
      };
      window.__mitraDeleteChat = async function(uid, chatId){
        try { await deleteDoc(doc(db, "users", uid, "chats", chatId)); return true; }
        catch(e){ console.error("Mitra: deleteChat failed", e); return false; }
      };

      window.__mitraSendFeedback = async function(uid, text){
        try {
          await addDoc(collection(db, "feedback"), { uid: uid || null, text, createdAt: serverTimestamp() });
          return { ok:true };
        } catch(e){ console.error("Mitra: sendFeedback failed", e); return { ok:false }; }
      };
    } catch(e){ console.error("Mitra: Firebase init failed", e); }
  }
