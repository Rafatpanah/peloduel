import { useState } from "react";
import Link from "next/link";
import styles from "../styles/SideNavBar.module.css";

export default function SideNavBar({ children }) {
  const [sideBarOpen, setSideBarOpen] = useState(true);
  const Menus = [
    { title: "Dashboard", src: "Chart_fill", path: "/" },
    { title: "Inbox", src: "Chat", path: "/" },
    { title: "Accounts", src: "User", path: "/" },
    { title: "Schedule ", src: "Calendar", path: "/" },
    { title: "Search", src: "Search", path: "/" },
    { title: "Analytics", src: "Chart", path: "/" },
    { title: "Files ", src: "Folder", path: "/" },
    { title: "Setting", src: "Setting", path: "/" },
  ];

  return (
    <>
      <div className={styles.nav_container_flex}>
        <div
          className={`${styles.nav_container} ${
            sideBarOpen
              ? styles.nav_container_open
              : styles.nav_container_closed
          }`}
        >
          <img
            src="/img/control.png"
            className={`${styles.arrow} ${
              sideBarOpen ? styles.arrow_open : styles.arrow_closed
            }`}
            onClick={() => setSideBarOpen(!sideBarOpen)}
          />
          <ul className={styles.menu}>
            {Menus.map((menu, index) => (
              <li key={index} className={styles.menu_item}>
                <Link href={menu.path}>
                  <a>
                    <img
                      className={styles.menu_img}
                      src={`/img/${menu.src}.png`}
                    />
                    {/* <span
                      className={
                        sideBarOpen
                          ? styles.menu_text_visible
                          : styles.menu_text_hidden
                      }
                    >
                      {menu.title}
                    </span> */}
                    {sideBarOpen ? (
                      <span className={styles.menu_item}>{menu.title}</span>
                    ) : null}
                  </a>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
