import { useState } from "react";
import SideNavBar from "./SideNavBar";
import { css } from "@emotion/react";
import Image from "next/image";

export default function Layout({ children, menus }) {
  const [sideBarOpen, setSideBarOpen] = useState(false);

  return (
    <>
      <header
        css={css`
          display: flex;
          position: fixed;
          top: 0;
          z-index: 3;
          font-size: 20px;
          background-color: darkorchid;
          color: aliceblue;
          height: 50px;
          width: 100%;
          justify-content: center;
          align-items: center;
        `}
      >
        <button
          type="button"
          aria-label="Navigation menu"
          aria-expanded={sideBarOpen}
          onClick={() => setSideBarOpen((open) => !open)}
          css={css`
            position: fixed;
            background: transparent;
            border: 0;
            padding: 0;
            margin: 0;
            top: 5px;
            left: 10px;
            transition: 450ms;
            transform: ${sideBarOpen ? "rotate(180deg)" : "rotate(0deg)"};
          `}
        >
          <Image alt="" height={40} width={40} src="/img/menu_3.webp" />
        </button>
        PeloDuel
      </header>
      <SideNavBar {...{ menus, sideBarOpen, setSideBarOpen }} />
      <main
        css={css`
          padding-top: 50px;
          &::after {
            position: fixed;
            content: "";
            z-index: 1;
            inset: 0px;
            opacity: ${sideBarOpen ? "1" : "0"};
            background-color: rgba(0, 0, 0, 0.33);
            transition: opacity 450ms cubic-bezier(0.23, 1, 0.32, 1) 0s
              ${
                sideBarOpen
                  ? "transform 0ms cubic-bezier(0.23, 1, 0.32, 1) 450ms"
                  : null
              };
            transform: ${sideBarOpen ? "translateX(0%)" : "translateX(-100%)"};
          }
        `}
        onClick={() => setSideBarOpen(false)}
      >
        {children}
      </main>
      {/* <footer
        css={css`
          display: flex;
          align-content: center;
          font-size: 20px;
          background-color: lightsalmon;
          color: aliceblue;
          height: 50px;
          width: 100%;
          justify-content: center;
          align-items: center;
        `}
      >
        &copy; 2022
      </footer> */}
    </>
  );
}
