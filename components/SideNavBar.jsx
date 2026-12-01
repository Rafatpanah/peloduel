import Image from "next/image";
import Link from "next/link";
import { css } from "@emotion/react";

export default function SideNavBar({ menus, sideBarOpen, setSideBarOpen }) {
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
          transform: ${
            sideBarOpen ? "translateX(0px)" : "translateX(calc(-100% - 10px))"
          };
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
              <Link href={menu.path} onClick={() => setSideBarOpen(false)}>
                <Image
                  alt={menu.title}
                  width={40}
                  height={40}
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
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
