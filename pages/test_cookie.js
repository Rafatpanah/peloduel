import Head from "next/head";
import Image from "next/image";
import styles from "../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import Router from "next/router";
import { decode } from "jsonwebtoken";

export async function getServerSideProps(context) {
  const token = context.req.cookies.JWTCookie;
  const test = decode(token);

  const allData = {
    test,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

export default function Home({ allData: { test } }) {
  console.log(test);

  return (
    <main>
      <div className={styles.container}>
        <h1>Test Cookie</h1>
        <Link href="/">
          <a>Home</a>
        </Link>
        <br></br>
        <br></br>
        <div>
          <h2>asdf</h2>
        </div>
      </div>
    </main>
  );
}
