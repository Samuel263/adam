export default function Svg({ h }: { h: string }) {
  return (
    <span
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: h }}
    />
  );
}
