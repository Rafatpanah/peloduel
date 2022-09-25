import Head from "next/head";
import Image from "next/image";
import styles from "../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import { useRouter } from "next/router";
import { verify } from "../components/util";

export async function getServerSideProps(context) {
  const JWTsecret = process.env.SECRET;
  if (context.req.cookies.JWTCookie) {
    try {
      var { session_id, user_id, dbFound } = await verify({
        token: context.req.cookies.JWTCookie,
        secret: JWTsecret,
      });
      return {
        redirect: {
          permanent: false,
          destination: "/app",
        },
      };
    } catch (err) {
      console.log("not verified");
    }
  }

  return {
    props: {}, // will be passed to the page component as props
  };
}

export default function Home() {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });
  const router = useRouter();

  const [loginFailed, setLoginFailed] = useState(() => false);

  const [userCredentials, setUserCredentials] = useState(() => ({
    username: null,
    password: null,
  }));

  useEffect(() => {
    const indexedDB =
      window.indexedDB ||
      window.mozIndexedDB ||
      window.webkitIndexedDB ||
      window.msIndexedDB ||
      window.shimIndexedDB;
    if (!indexedDB) {
      console.log("IndexedDB could not be found in this browser.");
    }
  }, []);

  const handleSubmit = async (event) => {
    setLoginFailed(false);
    NProgress.start();
    event.preventDefault();

    // const existingIndexedDBPromis = await indexedDB.databases();
    const existingIndexedDB = (await indexedDB.databases()).map(
      (db) => db.name
    );

    const sendToAPI = { ...userCredentials, db_names: existingIndexedDB };
    // console.log(sendToAPI);

    const userLogin = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sendToAPI),
    });
    const userLoginResponse = await userLogin.json();

    NProgress.done();

    userLogin.status < 300 ? router.push("/app/") : setLoginFailed(true);
  };

  return (
    <main>
      <div className={styles.main}>
        <Head>
          <title>Login</title>
          <meta name="description" content="Track Peloton Stats" />
          <link rel="icon" href="/favicon.ico" />
        </Head>

        <h1>Login</h1>
        <p className={styles.description2}>Log in with your Peloton account.</p>
        <details>
          <summary>Why?</summary>
          <p className={styles.description3}>
            <i>
              Peloton does not currently offer a way to authenticate via OAuth.
              <br></br>The unofficial API authenticates with the Peloton user
              credentials.
              <br></br>
              No email addresses or passwords are stored, only used to
              authenticate with the API.
            </i>
          </p>
        </details>

        <br></br>
        <Link href="/">
          <a>Home</a>
        </Link>
        <br></br>
        <div>{loginFailed ? <h2>Login Failed!</h2> : null}</div>
        <div>
          <form onSubmit={handleSubmit}>
            <label htmlFor="username">e-mail address</label>
            <br></br>
            <input
              type="text"
              id="username"
              name="username"
              onChange={(event) => {
                setUserCredentials((state) => ({
                  ...state,
                  username: event.target.value,
                }));
              }}
            ></input>
            <br></br>
            <label htmlFor="password">password</label>
            <br></br>
            <input
              type="password"
              id="password"
              name="password"
              autoComplete="off"
              onChange={(event) => {
                setUserCredentials((state) => ({
                  ...state,
                  password: event.target.value,
                }));
              }}
            ></input>
            <br></br>
            <input type="submit" value="Submit"></input>
          </form>
        </div>
      </div>
    </main>
  );
}
