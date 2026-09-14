import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDjxV9tQQbzNXBut-EUascgfi4mMoLkT3o",
  authDomain: "the-records-project.firebaseapp.com",
  projectId: "the-records-project",
  storageBucket: "the-records-project.firebasestorage.app",
  messagingSenderId: "1063817221406",
  appId: "1:1063817221406:web:015e1011f31892a4c7a50f",
  measurementId: "G-FVWT14N33T"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
