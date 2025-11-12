"use client";

import CommentBox from "./components/CommentBox";

export default function Page() {
  return (
    <div className="page">
      <h1 className="title">Comment Box</h1>
      <p className="subtitle">Share your thoughts below. Your comments stay in this browser.</p>
      <CommentBox />
    </div>
  );
}
