import { Navigate } from "react-router-dom";
import { getToken } from "../api";

export default function RequireAuth({ children }) {
  // Token presence is the MVP auth guard; backend still validates token per request
  const token = getToken();

  // replace prevents the protected URL being stored in browser history after redirect
  if (!token) return <Navigate to="/login" replace />;

  // When authenticated, render the protected page tree as-is
  return children;
}