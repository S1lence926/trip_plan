/* src/components/NotFound.jsx — 404. */

export default function NotFound({ search }) {
  return (
    <div className="container">
      <div className="card">
        <h2>Поездка не найдена</h2>
        <p className="muted">Проверьте адрес страницы: он должен выглядеть как <code>/trip?c=TUR&s=2027-03-01&e=2027-03-05&d=1500</code></p>
        {search && <p className="muted">Ваш адрес: {search}</p>}
      </div>
    </div>
  );
}
