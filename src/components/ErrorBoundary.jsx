import { Component } from 'react';

/** Lỗi bất ngờ trong một màn hình -> hiện thông báo và nút tải lại, thay vì trang trắng */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Mol gặp lỗi:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="container crash" role="alert">
        <h2>Có lỗi xảy ra</h2>
        <p>Màn hình này gặp sự cố ngoài ý muốn. Tiến độ đã lưu vẫn còn nguyên.</p>
        <div className="crash-actions">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
          {this.props.onHome && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                this.setState({ error: null });
                this.props.onHome();
              }}
            >
              Về danh sách bài
            </button>
          )}
        </div>
      </main>
    );
  }
}
