import { useAuth } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }) {

  const { isLoaded, isSignedIn } = useAuth();


  // Clerk is still checking authentication
  if (!isLoaded) {

    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontSize: "20px",
        }}
      >
        Loading...
      </div>
    );

  }


  // User is not logged in
  if (!isSignedIn) {

    return <Navigate to="/login" replace />;

  }


  // User is logged in
  return children;

}

export default ProtectedRoute;