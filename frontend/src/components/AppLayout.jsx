import NavBar from "./NavBar";

export default function AppLayout({ children }) {
  return (
    <>
      <NavBar />
      <div className="container">
        {children}
      </div>
    </>
  );
}
