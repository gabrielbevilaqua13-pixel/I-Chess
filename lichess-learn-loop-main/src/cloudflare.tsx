import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();
router.subscribe("onResolved", () => {
  document.title = router.state.matches.flatMap(m => m.meta ?? []).reverse()
    .find(tag => tag && "title" in tag)?.title ?? "Mestre Interior";
});
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
