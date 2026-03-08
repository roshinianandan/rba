import { useState } from "react";
import "./App.css";
import axios from "axios";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

function App() {
  const API = "http://localhost:4000";

  const GOOGLE_CLIENT_ID =
    "1046051196224-lk48tmedod6djanelt7in2su4fe8j4sb.apps.googleusercontent.com";

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [msg, setMsg] = useState("");

  const [token, setToken] = useState(localStorage.getItem("token"));

  const [role, setRole] = useState(localStorage.getItem("role"));

  const login = async () => {
    try {
      const res = await axios.post(`${API}/login`, form);

      setToken(res.data.token);
      setRole(res.data.role);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      setMsg("Login successful");
    } catch (err) {
      setMsg(err.response?.data?.message || "Login failed");
    }
  };

  const logout = () => {
    setToken(null);
    setRole(null);
    localStorage.removeItem("token");
    localStorage.removeItem("role");
  };

  const adminAPI = async () => {
    try {
      const res = await axios.get(API + "/admin", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });
      setMsg(res.data.message);
    } catch (err) {
      setMsg(err.response?.data?.message || "Access denied");
    }
  };

  const userAPI = async () => {
    try {
      const res = await axios.get(API + "/profile", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      setMsg(res.data.message);
    } catch (err) {
      setMsg("Invalid Token / Login again");
    }
  };

  const googleLogin = async (credentialResponse) => {
    try {
      // Send Google ID Token to backend
      const res = await axios.post(`${API}/auth/google`, {
        id_token: credentialResponse.credential,
      });
      localStorage.setItem("token", res.data.token);
      setToken(res.data.token);
      alert("Google Login Success!");
    } catch (err) {
      alert("Google Login Failed");
    }
  };

  //Not logged in
  if (!token) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <div>
          <h2>Login</h2>
          <input
            value={form.email}
            placeholder="email"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          ></input>
          <input
            value={form.password}
            placeholder="password"
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          ></input>
          <button onClick={login}>Login</button>
          <p>{msg}</p>
          <div style={{ marginTop: 50, textAlign: "center" }}>
            <h2>Login with Google</h2>
            {/* Google Sign In Button */}
            <GoogleLogin
              onSuccess={googleLogin}
              onError={() => alert("Google Login Failed")}
            />
          </div>
        </div>
      </GoogleOAuthProvider>
    );
  }

  //Has logged in
  return (
    <>
      <h2>Logged In</h2>
      <button onClick={userAPI}>UserAPI</button>
      {role === "admin" && <button onClick={adminAPI}>Admin</button>}

      <button onClick={logout}>Logout</button>
      <p>{msg}</p>
    </>
  );
}

export default App;
