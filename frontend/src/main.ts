import "@fontsource-variable/mona-sans/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./styles/base.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
