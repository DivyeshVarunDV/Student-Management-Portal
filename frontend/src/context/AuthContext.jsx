import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();
const backendUrl = import.meta.env.VITE_BACKEND_URL;
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const getUserFromStorage = () => {
    try {
      const storedUser = localStorage.getItem("faculty_portal_user");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
      console.error("Error reading user from localStorage:", error);
      return null;
    }
  };

  const saveUserToStorage = (userData) => {
    try {
      if (userData) {
        localStorage.setItem("faculty_portal_user", JSON.stringify(userData));
      } else {
        localStorage.removeItem("faculty_portal_user");
        localStorage.removeItem("user");
        localStorage.removeItem("student_portal_user");
      }
    } catch (error) {
      console.error("Error saving user to localStorage:", error);
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        console.log("Checking session...");
        setLoading(true);

        const storedUser = getUserFromStorage();
        if (storedUser) {
          console.log("Found user in localStorage:", storedUser);

          try {
            const response = await fetch(`${backendUrl}/api/auth/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ user: storedUser }),
            });

            if (response.ok) {
              setUser(storedUser);
            } else {
              console.log("Session verification failed, clearing storage");
              saveUserToStorage(null);
              setUser(null);
            }
          } catch (error) {
            console.log("Session verification failed:", error);
            setUser(storedUser);
          }
        } else {
          console.log("No user found in localStorage");
          setUser(null);
        }
      } catch (error) {
        console.log("Session check failed:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);

  useEffect(() => {
    if (user) {
      saveUserToStorage(user);
    }
  }, [user]);

  const login = async (email, employee_id, password) => {
    try {
      console.log("Attempting login with:", email, employee_id);
      console.log("Backend URL:", backendUrl);

      if (!backendUrl || backendUrl === 'undefined') {
        throw new Error("Backend server URL not configured. Please check your environment variables.");
      }

      const response = await fetch(`${backendUrl}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          employee_id: employee_id.trim(),
          password: password.trim(),
        }),
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Backend server not found. Please ensure the server is running on port 5000.");
        }
        if (response.status >= 500) {
          throw new Error("Backend server error. Please try again later.");
        }
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success && data.user) {
        const userData = {
          ...data.user,
          welcomeMessage: `Welcome ${data.user.name}!`,
          lastActivity: new Date().toISOString(),
        };

        setUser(userData);
        saveUserToStorage(userData);
        console.log("Login successful:", userData);
        return userData;
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Login failed:", error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error("Cannot connect to backend server. Please ensure the server is running on http://localhost:5000");
      }
      
      throw new Error(error.message || "Login failed");
    }
  };

  const logout = async () => {
    try {
      console.log("Logging out...");

      try {
        await fetch(`${backendUrl}/api/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        });
      } catch (error) {
        console.log(
          "Logout API call failed, continuing with local logout:",
          error
        );
      }
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null);
      saveUserToStorage(null);
    }
  };

  const refresh = async () => {
    try {
      if (user) {
        const updatedUser = {
          ...user,
          lastActivity: new Date().toISOString(),
        };
        setUser(updatedUser);
        saveUserToStorage(updatedUser);
      }
    } catch (error) {
      console.error("Refresh failed:", error);
      setUser(null);
      saveUserToStorage(null);
      throw error;
    }
  };

  const updateActivity = () => {
    if (user) {
      const updatedUser = {
        ...user,
        lastActivity: new Date().toISOString(),
      };
      setUser(updatedUser);
      saveUserToStorage(updatedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        refresh,
        loading,
        updateActivity,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
