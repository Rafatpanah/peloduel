// import { useState } from "react";
// import Link from "next/link";
import { css, cx } from "@emotion/css";

export default function Footer({ children }) {
  return (
    <>
      <footer
        className={css`
          display: flex;
          align-content: center;
          font-size: 20px;
          background-color: red;
          color: aliceblue;
          height: 50px;
          width: 100%;
          justify-content: center;
          align-items: center;
        `}
      >
        footer
      </footer>
    </>
  );
}
