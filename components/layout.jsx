import SideNavBar from "./SideNavBar";
import styles from "../styles/SideNavBar.module.css";

export default function Layout({ children }) {
  return (
    <>
      <div className={styles.container_flex}>
        <SideNavBar />
        <div className={styles.container_block}>
          <h1>PeloDuel</h1>
          <h2>
            Header goes here make it long so I can see what it might look like
          </h2>
          <main>{children}</main>
        </div>
        {/* <Footer /> */}
      </div>
    </>
  );
}
