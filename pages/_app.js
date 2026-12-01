import "../styles/globals.css";
import "../styles/nprogress.css";
import { useRouter } from "next/router";
import { useEffect } from "react";
import NProgress from "nprogress";
import TagManager from "react-gtm-module";
import Layout from "../components/layout";
import { Analytics } from "@vercel/analytics/react";

function MyApp({ Component, pageProps }) {
  const router = useRouter();
  const tokenEntry = router.pathname === "/connect";

  useEffect(() => {
    if (!tokenEntry) {
      TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
    }
  }, [tokenEntry]);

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

  const menus = [
    { title: "Home", src: "home.png", path: "/" },
    { title: "Login", src: "User.png", path: "/login" },
    { title: "Dashboard", src: "User.png", path: "/app" },
    { title: "Calendar", src: "Calendar.png", path: "/app/calendar" },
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
  const menusLoggedIn = [
    { title: "Home", src: "home.png", path: "/" },
    { title: "Logout", src: "User.png", path: "/app" },
    { title: "Dashboard", src: "User.png", path: "/app" },
    { title: "Calendar", src: "Calendar.png", path: "/app/calendar" },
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

  const pageMenus = router.pathname.startsWith("/app") ? menusLoggedIn : menus;
  return (
    <>
      <Layout menus={pageMenus}>
        {pageProps.serviceError ? (
          <p role="alert">{pageProps.serviceError}</p>
        ) : (
          <Component {...pageProps} />
        )}
      </Layout>
      {!tokenEntry && <Analytics />}
    </>
  );
}

export default MyApp;
