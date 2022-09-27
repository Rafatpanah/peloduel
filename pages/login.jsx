import Head from "next/head";
import Image from "next/image";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import { useRouter } from "next/router";
import { verify } from "../components/util";
import { css, cx } from "@emotion/css";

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
  console.log("log in page was rendered");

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

    // const existingIndexedDBPromise = await indexedDB.databases();
    const existingIndexedDB = (await indexedDB.databases()).map(
      (db) => db.name
    );

    const sendToAPI = { ...userCredentials, db_names: existingIndexedDB };
    // console.log(sendToAPI);

    try {
      const userLogin = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sendToAPI),
      });
      // const userLoginResponse = await userLogin.json();

      console.log("login status:", userLogin.status);
      NProgress.done();
      // userLogin.status < 300 ? router.push("/app/") : setLoginFailed(true);
      if (userLogin.status < 300) {
        console.log("logged in");
        console.log("All cookies:", document.cookie);
        return router.push("/app");
        // location.href = "/app";
        console.log("somehow made it here");
      } else {
        console.log("error in logging in");
        setLoginFailed(true);
        return null;
      }
    } catch (error) {
      setLoginFailed(true);
      NProgress.done();
      return null;
    }

    // NProgress.done();
    // userLogin.status < 300 ? router.push("/app/") : setLoginFailed(true);
  };

  return (
    <main
      className={css`
        display: flex;
        flex-direction: column;
        align-items: center;
        min-height: 80vh;
      `}
    >
      <Head>
        <title>Login</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <p
        className={css`
          display: flex;
          margin-top: 50px;
        `}
      >
        Log in with your Peloton account.
      </p>
      <details
        className={css`
          padding: 5px;
          padding-bottom: 40px;
          width: 90%;
          text-align: center;
        `}
      >
        <summary>Why do you need your Peloton credentials?</summary>
        <ul
          className={css`
            margin: 0;
            padding: 10px;
            list-style-type: none;
            & > li {
              margin: 10px;
              font-style: italic;
            }
          `}
        >
          <li>
            Peloton does not currently offer a way to authenticate via OAuth.
          </li>
          <li>
            The unofficial API authenticates with the Peloton user credentials.
          </li>
          <li>
            No email addresses or passwords are stored, only used to
            authenticate with the API.
          </li>
        </ul>
      </details>
      <div>{loginFailed ? <h2>Login Failed!</h2> : null}</div>
      <div>
        <form
          className={css`
            display: block;
            text-align: center;
          `}
          onSubmit={handleSubmit}
        >
          <label
            className={css`
              display: block;
              text-align: center;
            `}
            htmlFor="username"
          >
            E-Mail Address
          </label>
          <input
            className={css`
              display: block;
              text-align: center;
              width: 300px;
            `}
            type="text"
            id="username"
            name="username"
            onChange={(event) => {
              setUserCredentials((state) => ({
                ...state,
                username: event.target.value,
              }));
              setLoginFailed(false);
            }}
          ></input>
          <label
            className={css`
              display: block;
              text-align: center;
            `}
            htmlFor="password"
          >
            Password
          </label>
          <input
            className={css`
              display: block;
              text-align: center;
              width: 300px;
            `}
            type="password"
            id="password"
            name="password"
            autoComplete="off"
            onChange={(event) => {
              setUserCredentials((state) => ({
                ...state,
                password: event.target.value,
              }));
              setLoginFailed(false);
            }}
          ></input>
          <input
            className={css`
              display: block;
              margin: 10px 0 10px 0;
            `}
            type="submit"
            value="Submit"
          ></input>
        </form>
      </div>
    </main>
  );
}
