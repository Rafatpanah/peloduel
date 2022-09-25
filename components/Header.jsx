// import { useState } from "react";
// import Link from "next/link";
import { css, cx } from "@emotion/css";

export default function Header({ children }) {
  return (
    <>
      <header
        className={css`
          display: flex;
          position: fixed;
          top: 0;
          z-index: 1;
          font-size: 20px;
          background-color: blue;
          color: aliceblue;
          height: 50px;
          width: 100%;
          justify-content: center;
          align-items: center;
        `}
      >
        header asdfadsf
      </header>
    </>
  );
}
