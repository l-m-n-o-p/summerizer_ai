import { logo } from "../assets";

const Hero = () => {
  return (
    <header className="w-full flex justify-center items-center flex-col">
      <nav className="flex justify-start items-center w-full mb-12 pt-5">
        <img src={logo} alt="Summer-ai-zer" className="brand_logo" />
      </nav>

      <p className="hero_eyebrow">
        <span className="hero_eyebrow_dot" />
        A clearer read, in seconds
      </p>
      <h1 className="head_text">
        Summarize Articles &amp; Documents with <br className="max-md:hidden" />
        <span className="orange_gradient">Summer-ai-zer</span>
      </h1>
      <h2 className="desc">
        Turn articles and documents into clear, skimmable takeaways. Paste a
        link or upload a file to get started.
      </h2>
    </header>
  );
};

export default Hero;
