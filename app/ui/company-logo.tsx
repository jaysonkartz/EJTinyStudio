import Link from "next/link";
import Image from "next/image";

export default function CompanyLogo() {
  return (
    <Link
      aria-label="Go to homepage"
      className="inline-flex w-full items-center justify-center"
      href="/"
    >
      {/* <Image
        priority
        alt="HongGuan Logo"
        className="h-auto w-full max-w-[280px] cursor-pointer rounded-lg object-contain transition-opacity hover:opacity-90"
        height={140}
        src="/HongGuan_Icon.jpg"
        width={280}
      /> */}
    </Link>
  );
}
