import React from "react";

export default function VoiceCat({ listening = false }) {
  return (
    <svg
      className={`aia-cat-avatar${listening ? " listening" : ""}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <path className="aia-cat-tail" d="M66 74c19 4 25 17 17 22-5 3-10 1-11-3" />
      <ellipse className="aia-cat-body" cx="49" cy="76" rx="27" ry="19" />
      <g className="aia-cat-head">
        <path className="aia-cat-fur" d="m23 44 3-29 22 17 22-17 8 31z" />
        <path className="aia-cat-ear" d="m31 24 11 9-14 1zm36 0-11 9 14 1z" />
        <ellipse className="aia-cat-fur" cx="49" cy="49" rx="31" ry="27" />
        <path className="aia-cat-eye" d="M36 49q5-6 10 0" />
        <path className="aia-cat-eye" d="M53 49q5-6 10 0" />
        <path className="aia-cat-nose" d="m45 56 4 4 4-4q-4-3-8 0" />
        <path className="aia-cat-mouth" d="M49 60q-4 5-8 2m8-2q4 5 8 2" />
        <path className="aia-cat-whiskers" d="M23 55H12m12 6-10 2m57-8h11m-12 6 10 2" />
        <circle className="aia-cat-blush" cx="34" cy="58" r="3" />
        <circle className="aia-cat-blush" cx="64" cy="58" r="3" />
      </g>
    </svg>
  );
}
