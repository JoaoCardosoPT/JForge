export default function WorkflowIcon({ name, size = 20 }) {
  const src = `${import.meta.env.BASE_URL}icons/workflow/${name}.png`;
  return (
    <span className="workflow-icon" aria-hidden="true"
      style={{ '--icon-image': `url("${src}")`, '--icon-size': `${size}px` }} />
  );
}
