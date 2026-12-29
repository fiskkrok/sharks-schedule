export default function TeamLogo({ team, mode, className = 'size-9' }) {
  return (
    <img
      src={mode === 'dark' ? team.darkLogo : team.logo}
      alt=""
      loading="lazy"
      className={`object-contain ${className}`}
    />
  );
}
