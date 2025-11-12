"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "comments-v1";
const MAX_LEN = 280;

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadComments() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveComments(comments) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
  } catch {}
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function classNames(...parts) {
  return parts.filter(Boolean).join(" ");
}

function sanitize(text) {
  return text.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
}

export default function CommentBox() {
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("new");
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setComments(loadComments());
  }, []);

  useEffect(() => {
    saveComments(comments);
  }, [comments]);

  const rootComments = useMemo(
    () => comments.filter((c) => !c.parentId),
    [comments]
  );

  const byParent = useMemo(() => {
    const map = new Map();
    for (const c of comments) {
      if (!c.parentId) continue;
      const arr = map.get(c.parentId) || [];
      arr.push(c);
      map.set(c.parentId, arr);
    }
    for (const [k, arr] of map) {
      arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return map;
  }, [comments]);

  function getReplies(parentId) {
    return byParent.get(parentId) || [];
  }

  function submit(content, parentId) {
    const text = sanitize(content).trim();
    if (!text || text.length > MAX_LEN) return;
    const newComment = {
      id: generateId(),
      parentId: parentId || null,
      author: "You",
      content: text,
      createdAt: new Date().toISOString(),
      likes: 0,
      edited: false,
    };
    setComments((prev) => [newComment, ...prev]);
    if (!parentId) setDraft("");
  }

  function updateComment(id, nextText) {
    const text = sanitize(nextText).trim();
    if (!text || text.length > MAX_LEN) return;
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, content: text, edited: true } : c))
    );
    setEditingId(null);
  }

  function removeComment(id) {
    setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
  }

  function like(id) {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, likes: c.likes + 1 } : c))
    );
  }

  const sortedRoot = useMemo(() => {
    const arr = [...rootComments];
    if (filter === "top") arr.sort((a, b) => b.likes - a.likes);
    else arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return arr;
  }, [rootComments, filter]);

  useEffect(() => {
    if (replyingTo || editingId) {
      inputRef.current?.focus();
    }
  }, [replyingTo, editingId]);

  return (
    <div className="comment-box">
      <div className="composer">
        <textarea
          ref={replyingTo || editingId ? inputRef : null}
          value={editingId ? comments.find((c) => c.id === editingId)?.content ?? "" : replyingTo ? "" : draft}
          onChange={(e) =>
            editingId
              ? null
              : setDraft(e.target.value)
          }
          placeholder={
            editingId
              ? "Edit your comment..."
              : replyingTo
              ? "Write a reply..."
              : "Write a comment..."
          }
          maxLength={MAX_LEN}
          className="textarea"
        />

        <div className="composer-actions">
          <div className="counter">
            {(editingId
              ? (comments.find((c) => c.id === editingId)?.content ?? "").length
              : replyingTo
              ? 0
              : draft.length)}/{MAX_LEN}
          </div>

          {editingId ? (
            <div className="row">
              <button
                className="btn"
                onClick={() => setEditingId(null)}
                aria-label="Cancel edit"
              >
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() =>
                  updateComment(
                    editingId,
                    comments.find((c) => c.id === editingId)?.content ?? ""
                  )
                }
                aria-label="Save edit"
              >
                Save
              </button>
            </div>
          ) : replyingTo ? (
            <div className="row">
              <button className="btn" onClick={() => setReplyingTo(null)}>
                Cancel
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  const el = inputRef.current;
                  if (!el) return;
                  submit(el.value, replyingTo);
                  el.value = "";
                  setReplyingTo(null);
                }}
              >
                Reply
              </button>
            </div>
          ) : (
            <button
              className="btn primary"
              onClick={() => submit(draft)}
              disabled={!draft.trim()}
            >
              Post
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <div className="segmented">
          <button
            className={classNames("seg", filter === "new" && "active")}
            onClick={() => setFilter("new")}
          >
            New
          </button>
          <button
            className={classNames("seg", filter === "top" && "active")}
            onClick={() => setFilter("top")}
          >
            Top
          </button>
        </div>
      </div>

      <ul className="list">
        {sortedRoot.length === 0 && (
          <li className="empty">No comments yet. Be the first!</li>
        )}
        {sortedRoot.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            getReplies={getReplies}
            onReply={(id) => {
              setEditingId(null);
              setReplyingTo(id);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            onEdit={(id) => {
              setReplyingTo(null);
              setEditingId(id);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            onDelete={removeComment}
            onLike={like}
            setComments={setComments}
          />
        ))}
      </ul>
    </div>
  );
}

function CommentItem({ comment, getReplies, onReply, onEdit, onDelete, onLike, setComments }) {
  const [isEditing, setIsEditing] = useState(false);
  const [localDraft, setLocalDraft] = useState(comment.content);

  useEffect(() => {
    setLocalDraft(comment.content);
  }, [comment.content]);

  const replies = getReplies(comment.id);

  return (
    <li className="item">
      <div className="avatar" aria-hidden>
        {comment.author[0]}
      </div>
      <div className="content">
        <div className="meta">
          <span className="author">{comment.author}</span>
          <span className="dot">?</span>
          <span className="time">{timeAgo(comment.createdAt)}{comment.edited ? " ? edited" : ""}</span>
        </div>

        {isEditing ? (
          <div className="edit-area">
            <textarea
              className="textarea small"
              value={localDraft}
              onChange={(e) => setLocalDraft(e.target.value)}
              maxLength={MAX_LEN}
            />
            <div className="row">
              <button className="btn" onClick={() => { setIsEditing(false); setLocalDraft(comment.content); }}>Cancel</button>
              <button
                className="btn primary"
                onClick={() => {
                  const text = sanitize(localDraft).trim();
                  if (!text) return;
                  setComments((prev) => prev.map((c) => c.id === comment.id ? { ...c, content: text, edited: true } : c));
                  setIsEditing(false);
                }}
              >Save</button>
            </div>
          </div>
        ) : (
          <p className="text">{comment.content}</p>
        )}

        <div className="actions">
          <button className="action" onClick={() => onLike(comment.id)} aria-label="Like">
            ?? {comment.likes}
          </button>
          <button className="action" onClick={() => onReply(comment.id)} aria-label="Reply">
            Reply
          </button>
          <button className="action" onClick={() => setIsEditing(true)} aria-label="Edit">
            Edit
          </button>
          <button className="action danger" onClick={() => onDelete(comment.id)} aria-label="Delete">
            Delete
          </button>
        </div>

        {replies.length > 0 && (
          <ul className="list nested">
            {replies.map((r) => (
              <CommentItem
                key={r.id}
                comment={r}
                getReplies={getReplies}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
                onLike={onLike}
                setComments={setComments}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
