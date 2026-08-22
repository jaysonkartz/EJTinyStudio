import Link from "next/link";
import Image from "next/image";

export default function CompanyLogo() {
  return (
    <Link aria-label="Go to homepage" className="inline-flex" href="/">
      <Image
        priority
        alt="HongGuan Logo"
        className="cursor-pointer rounded-lg transition-opacity hover:opacity-90"
        height={100}
        src="/HongGuan_Icon.jpg"
        style={{ width: "auto", height: "auto", maxWidth: 200 }}
        width={200}
      />
    </Link>
  );
}
