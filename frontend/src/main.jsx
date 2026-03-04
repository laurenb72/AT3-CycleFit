import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./styles/theme.css";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import Profile from "./pages/Profile.jsx";
import Calendar from "./pages/Calendar.jsx";
import Learning from "./pages/Learning.jsx";
import ArticleDetail from "./pages/ArticleDetail.jsx";
import Cycle from "./pages/Cycle.jsx";
import Progress from "./pages/Progress.jsx";
import Workouts from "./pages/Workouts.jsx";
import DayDetail from "./pages/DayDetail.jsx";

import RequireAuth from "./components/RequireAuth.jsx";
import AppLayout from "./components/AppLayout.jsx";

function PrivateRoute({ children }) {
  // Wraps protected pages with auth enforcement + shared app shell (NavBar/layout)
  return (
    <RequireAuth>
      <AppLayout>{children}</AppLayout>
    </RequireAuth>
  );
}

// Create the React root once and mount the router tree into #root
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* BrowserRouter enables SPA navigation using the History API */}
    <BrowserRouter>
      <Routes>
        {/* Redirect the base path into the auth flow */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public routes do not require a token */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Private routes require a token and render within AppLayout */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <PrivateRoute>
              <Calendar />
            </PrivateRoute>
          }
        />
        <Route
          path="/learning"
          element={
            <PrivateRoute>
              <Learning />
            </PrivateRoute>
          }
        />
        <Route
          path="/learning/:id"
          element={
            <PrivateRoute>
              <ArticleDetail />
            </PrivateRoute>
          }
        />
        <Route
          path="/cycle"
          element={
            <PrivateRoute>
              <Cycle />
            </PrivateRoute>
          }
        />
        <Route
          path="/progress"
          element={
            <PrivateRoute>
              <Progress />
            </PrivateRoute>
          }
        />
        <Route
          path="/workouts"
          element={
            <PrivateRoute>
              <Workouts />
            </PrivateRoute>
          }
        />
        <Route
          path="/calendar/day/:date"
          element={
            <PrivateRoute>
              <DayDetail />
            </PrivateRoute>
          }
        />

        {/* Catch-all ensures unknown paths don’t render a blank screen */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);