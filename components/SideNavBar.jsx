import Link from "next/link";
import { css, cx } from "@emotion/css";

export default function SideNavBar({ sideBarOpen, setSideBarOpen }) {
  // const Menus = [
  //   { title: "Dashboard", src: "Chart_fill", path: "/" },
  //   { title: "Inbox", src: "Chat", path: "/" },
  //   { title: "Accounts", src: "User", path: "/" },
  //   { title: "Schedule ", src: "Calendar", path: "/" },
  //   { title: "Search", src: "Search", path: "/" },
  //   { title: "Analytics", src: "Chart", path: "/" },
  //   { title: "Files ", src: "Folder", path: "/" },
  //   { title: "Setting", src: "Setting", path: "/" },
  // ];
  const Menus = [
    { title: "Home", src: "home.png", path: "/" },
    { title: "App", src: "User.png", path: "/app" },
    // { title: "Challenge ", src: "Calendar.png", path: "/app/challenge" },
    {
      title: "Personal Stats",
      src: "Search.png",
      path: "/app/personal_stats",
    },
    { title: "Comparison", src: "Chart.png", path: "/app/comparison_stats" },
    {
      title: "Future Features",
      src: "under_construction.png",
      path: "/current_work",
    },
    { title: "About Us", src: "about_us.png", path: "/about_us" },
  ];

  return (
    <>
      <nav
        className={css`
          display: block;
          position: fixed;
          z-index: 2;
          margin: 0;
          margin-top: 50px;
          font-size: 20px;
          background-color: darkorchid;
          color: aliceblue;
          height: 100vh;
          width: 250px;
          white-space: nowrap;
          transform: ${sideBarOpen
            ? "translateX(0px)"
            : "translateX(calc(-100% - 10px))"};
          transition: transform 450ms cubic-bezier(0.23, 1, 0.32, 1) 0s;
        `}
      >
        <ul
          className={css`
            position: relative;
            margin: 0;
            padding: 20px;
            list-style-type: none;
          `}
        >
          {Menus.map((menu, index) => (
            <li
              className={css`
                &:hover {
                  background-color: gray;
                }
              `}
              key={index}
            >
              <Link href={menu.path}>
                <a onClick={() => setSideBarOpen(false)}>
                  <img
                    className={css`
                      padding: 10px;
                      vertical-align: middle;
                      height: 40px;
                    `}
                    src={`/img/${menu.src}`}
                  />
                  {sideBarOpen ? (
                    <span
                      className={css`
                        padding: 10px;
                        font-size: 20px;
                        color: aliceblue;
                      `}
                    >
                      {menu.title}
                    </span>
                  ) : null}
                </a>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
