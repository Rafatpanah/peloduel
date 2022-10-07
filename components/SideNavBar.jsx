import Link from "next/link";
import { css } from "@emotion/react";

export default function SideNavBar({ menus, sideBarOpen, setSideBarOpen }) {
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

  // const menus = [
  //   { title: "Home", src: "home.png", path: "/" },
  //   { title: "App", src: "User.png", path: "/app" },
  //   // { title: "Challenge ", src: "Calendar.png", path: "/app/challenge" },
  //   {
  //     title: "Personal Stats",
  //     src: "Search.png",
  //     path: "/app/personal_stats",
  //   },
  //   { title: "Comparison", src: "Chart.png", path: "/app/comparison_stats" },
  //   {
  //     title: "Future Features",
  //     src: "under_construction.png",
  //     path: "/current_work",
  //   },
  //   { title: "About Us", src: "about_us.png", path: "/about_us" },
  // ];

  return (
    <>
      <nav
        css={css`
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
          css={css`
            position: relative;
            margin: 0;
            padding: 20px;
            list-style-type: none;
          `}
        >
          {menus.map((menu, index) => (
            <li
              css={css`
                &:hover {
                  background-color: gray;
                }
              `}
              key={index}
            >
              <Link href={menu.path}>
                <a onClick={() => setSideBarOpen(false)}>
                  <img
                    css={css`
                      padding: 10px;
                      vertical-align: middle;
                      height: 40px;
                    `}
                    src={`/img/${menu.src}`}
                  />
                  {sideBarOpen ? (
                    <span
                      css={css`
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
