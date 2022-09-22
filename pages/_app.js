import "../styles/globals.css";
import "../styles/nprogress.css";
import { useRouter } from "next/router";
import React, { useState, useEffect } from "react";
import NProgress from "nprogress";
import Layout from "../components/layout";

function MyApp({ Component, pageProps }) {
  const router = useRouter();

  useEffect(() => {
    const handleStart = () => {
      NProgress.start();
    };
    const handleStop = () => {
      NProgress.done();
    };

    router.events.on("routeChangeStart", handleStart);
    router.events.on("routeChangeComplete", handleStop);
    router.events.on("routeChangeError", handleStop);

    return () => {
      router.events.off("routeChangeStart", handleStart);
      router.events.off("routeChangeComplete", handleStop);
      router.events.off("routeChangeError", handleStop);
    };
  }, [router]);

  return (
    // <>{loading.status ? <h2>Loading....</h2> : <Component {...pageProps} />}</>
    // <>
    //   <Component {...pageProps} />
    // </>
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}

export default MyApp;
