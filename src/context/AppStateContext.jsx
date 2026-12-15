import { createContext, useContext, useState } from "react";

const AppStateContext = createContext(null);

const initialUser = {
  name: "",
  email: "",
  password: "",
  university: "",
  year: "",
  field: "Engineering / Technology",
  branch: "Computer Science / IT",
  specialization: "Artificial Intelligence",
  medicalCourse: "",
};

export function AppStateProvider({ children }) {
  const [user, setUser] = useState(initialUser);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  return (
    <AppStateContext.Provider value={{ user, setUser, isAuthenticated, setIsAuthenticated }}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used inside AppStateProvider");
  return context;
}
