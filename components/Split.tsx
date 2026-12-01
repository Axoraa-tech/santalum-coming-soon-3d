/** Wraps each word so headlines can rise into view word by word. */
export default function Split({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className="w">
            <span>{w}</span>
          </span>{" "}
        </span>
      ))}
    </>
  );
}
