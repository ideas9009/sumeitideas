import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDjxV9tQQbzNXBut-EUascgfi4mMoLkT3o",
  authDomain: "the-records-project.firebaseapp.com",
  projectId: "the-records-project",
  storageBucket: "the-records-project.firebasestorage.app",
  messagingSenderId: "1063817221406",
  appId: "1:1063817221406:web:015e1011f31892a4c7a50f"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function test() {
  try {
    const userRef = doc(db, "users", "test");
    const docSnap = await getDoc(userRef);
    if (docSnap.exists()) {
      console.log("Document data:", docSnap.data());
    } else {
      console.log("No such document!");
    }
  } catch (e) {
    console.error("Error reading document: ", e);
  }
}

test();
