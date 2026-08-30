import { useEffect, useState } from "react";
import { ThemeContext } from "./ThemeContext";


// Theme Provider
export function ThemeProvider({ children }) {

  // Get saved theme
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");

    return savedTheme || "dark";
  });


  // Apply theme whenever it changes
  useEffect(() => {

    document.documentElement.setAttribute("data-theme", theme);

    localStorage.setItem("theme", theme);

  }, [theme]);


  // Toggle dark/light mode
  const toggleTheme = () => {

    setTheme((currentTheme) => {
      return currentTheme === "dark" ? "light" : "dark";
    });

  };


  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}