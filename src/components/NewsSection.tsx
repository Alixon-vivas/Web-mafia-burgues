import React, { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { NewsArticleRow } from '../types/mafia';
import { formatSpanishDate } from '../services/supabaseService';
import { SafeImage } from './SafeImage';

interface NewsSectionProps {
  articles: NewsArticleRow[];
  loading: boolean;
}

export const NewsSection: React.FC<NewsSectionProps> = ({ articles, loading }) => {
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleRow | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedArticle(null);
      }
    };
    if (selectedArticle) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedArticle]);

  return (
    <section id="noticias" className="py-16 sm:py-24 border-b border-[#E5E5E5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-2">
            Revista Mafia Burger
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414] text-balance">
            Noticias y Novedades
          </h2>
          <p className="mt-3 text-[#525252] text-base">
            Crónicas de nuestra cocina, lanzamientos de carta y próximos encuentros en Agustín
            Codazzi.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EFECE5]" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-32 bg-[#EFECE5] rounded" />
                  <div className="h-5 w-full bg-[#EFECE5] rounded" />
                  <div className="h-4 w-5/6 bg-[#EFECE5] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-10 text-center">
            <p className="font-editorial text-lg text-[#141414]">
              Próximamente nuevas historias de nuestra cocina
            </p>
            <p className="text-sm text-[#525252] mt-1">
              Las novedades y lanzamientos publicados desde el panel de administración aparecerán
              aquí automáticamente.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {articles.slice(0, 5).map((article) => (
              <article
                key={article.id}
                onClick={() => setSelectedArticle(article)}
                className="group cursor-pointer bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFE6]">
                  <SafeImage
                    src={article.imagen_url || ''}
                    alt={article.titulo}
                    fallbackTitle={article.categoria}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#525252] mb-2.5">
                    <span className="font-semibold text-[#A67B14]">{article.categoria}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={article.created_at}>
                      {formatSpanishDate(article.created_at)}
                    </time>
                  </div>

                  <h3 className="font-editorial text-xl font-semibold text-[#141414] leading-snug group-hover:text-[#A67B14] transition-colors">
                    {article.titulo}
                  </h3>

                  {article.resumen && (
                    <p className="mt-3 text-sm text-[#525252] leading-relaxed line-clamp-3 flex-1">
                      {article.resumen}
                    </p>
                  )}

                  <div className="mt-5 pt-4 border-t border-[#E5E5E5] flex items-center justify-between text-sm font-semibold text-[#141414]">
                    <span>Leer artículo completo</span>
                    <ArrowUpRight className="w-4 h-4 text-[#C8961E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Full Article Reading Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141414]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-modal-title"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E5E5]">
              <div className="flex items-center gap-2 text-xs text-[#525252]">
                <span className="font-semibold text-[#A67B14]">{selectedArticle.categoria}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={selectedArticle.created_at}>
                  {formatSpanishDate(selectedArticle.created_at)}
                </time>
              </div>
              <button
                type="button"
                aria-label="Cerrar artículo"
                onClick={() => setSelectedArticle(null)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141414] hover:bg-[#FAF9F6] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedArticle.imagen_url && (
              <div className="aspect-[16/10] w-full bg-[#F3EFE6] overflow-hidden">
                <SafeImage
                  src={selectedArticle.imagen_url}
                  alt={selectedArticle.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <h3
                id="news-modal-title"
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141414] leading-tight text-balance"
              >
                {selectedArticle.titulo}
              </h3>

              {selectedArticle.resumen && (
                <p className="mt-4 text-base font-medium text-[#141414]/85 leading-relaxed">
                  {selectedArticle.resumen}
                </p>
              )}

              <div className="mt-6 pt-6 border-t border-[#E5E5E5] space-y-4 text-[#525252] text-base leading-relaxed">
                {(selectedArticle.contenido || selectedArticle.resumen || '')
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
