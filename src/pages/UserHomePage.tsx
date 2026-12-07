import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  Search,
  Send,
  Users,
  Layers,
  GraduationCap,
  TrendingUp,
  Image as ImageIcon,
  ShieldAlert,
  Trash2,
  UserPlus,
  Loader2,
  AlertCircle,
  Check,
  Sparkles,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { SafetyModal } from '../components/SafetyModal';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { VerificationBadge } from '../components/VerificationBadge';
import { isSupabaseConfigured } from '../configuration/supabase';
import { BRAND_ASSETS } from '../config/brand';
import { SENEGAL_REGIONS } from '../config/senegal';
import { supabaseSocialService } from '../services';
import { AppRoute, AuthSessionUser, FeedPost, StudentCardItem, UserProfile } from '../types';

interface UserHomePageProps {
  profile: UserProfile;
  authUser?: AuthSessionUser | null;
  onNavigate: (route: AppRoute) => void;
  onOpenChat?: (partnerId: string) => void;
  onOpenDiscover?: (initialQuery: string) => void;
}

const ALLOWED_POST_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_POST_IMAGE_BYTES = 5 * 1024 * 1024;

export const UserHomePage: React.FC<UserHomePageProps> = ({
  profile,
  authUser,
  onNavigate,
  onOpenChat,
  onOpenDiscover,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [draftPost, setDraftPost] = useState('');
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [suggestions, setSuggestions] = useState<StudentCardItem[]>([]);
  const [busySuggestionId, setBusySuggestionId] = useState<string | null>(null);
  const [safetyPostTarget, setSafetyPostTarget] = useState<FeedPost | null>(null);
  const [failedPostImages, setFailedPostImages] = useState<Record<string, boolean>>({});
  const [welcomePosterFailed, setWelcomePosterFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const loadFeedAndSuggestions = useCallback(async () => {
    setLoadingPosts(true);
    const [postsRes, sugRes] = await Promise.all([
      supabaseSocialService.listFeedPosts(),
      supabaseSocialService.discoverStudents({}),
    ]);
    setLoadingPosts(false);

    if (postsRes.ok && postsRes.data) {
      setPosts(postsRes.data);
    }
    if (sugRes.ok && sugRes.data) {
      setSuggestions(sugRes.data.filter((s) => s.friendshipStatus !== 'accepted').slice(0, 3));
    }
  }, []);

  useEffect(() => {
    void loadFeedAndSuggestions();
  }, [loadFeedAndSuggestions, authUser?.id]);

  const clearSelectedImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setSelectedImageFile(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedbackError('');

    if (!ALLOWED_POST_IMAGE_TYPES.includes(file.type)) {
      setFeedbackError('Format d’image non pris en charge (JPG, PNG ou WebP uniquement).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_POST_IMAGE_BYTES) {
      setFeedbackError('La photo ne doit pas dépasser 5 Mo.');
      e.target.value = '';
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setSelectedImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleToggleLike = async (post: FeedPost) => {
    setFeedbackError('');
    if (!isSupabaseConfigured || !authUser) {
      setFeedbackError(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : les mentions J’aime sont enregistrées une fois Supabase connecté.'
          : 'Connecte-toi pour réagir aux publications.'
      );
      return;
    }

    const currentlyLiked = Boolean(post.isLiked);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              isLiked: !currentlyLiked,
              likesCount: currentlyLiked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
            }
          : p
      )
    );

    const res = await supabaseSocialService.togglePostLike(post.id, currentlyLiked);
    if (!res.ok) {
      setFeedbackError(res.errorMessage ?? 'Impossible de mettre à jour la réaction.');
      await loadFeedAndSuggestions();
    }
  };

  const handleComposerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError('');
    if (!draftPost.trim()) return;

    if (!isSupabaseConfigured || !authUser) {
      setFeedbackError(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : la publication réelle et le stockage photo nécessitent VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
          : 'Connecte-toi pour publier un message sur le fil.'
      );
      return;
    }

    setPublishing(true);
    let uploadedImageUrl: string | undefined;

    if (selectedImageFile) {
      const uploadRes = await supabaseSocialService.uploadPostImage(selectedImageFile);
      if (!uploadRes.ok || !uploadRes.data) {
        setPublishing(false);
        setFeedbackError(uploadRes.errorMessage ?? 'Échec du téléversement de l’image.');
        return;
      }
      uploadedImageUrl = uploadRes.data.publicUrl;
    }

    const res = await supabaseSocialService.createPost({
      content: draftPost.trim(),
      imageUrl: uploadedImageUrl,
      region: profile.regionId,
    });
    setPublishing(false);

    if (!res.ok || !res.data) {
      setFeedbackError(res.errorMessage ?? 'Impossible de publier ce message.');
      return;
    }

    const enrichedPost: FeedPost = {
      ...res.data,
      authorName: `${profile.firstName} ${profile.lastName}`.trim() || res.data.authorName,
      authorAvatar: profile.avatarUrl,
      authorSchool: profile.declaredSchoolName || res.data.authorSchool,
      authorVerification: profile.schoolVerificationStatus,
      authorClass: profile.className || res.data.authorClass,
      isOwnPost: true,
    };

    setPosts((prev) => [enrichedPost, ...prev]);
    setDraftPost('');
    clearSelectedImage();
  };

  const handleDeletePost = async (postId: string) => {
    setFeedbackError('');
    const res = await supabaseSocialService.deletePost(postId);
    if (!res.ok) {
      setFeedbackError(res.errorMessage ?? 'Impossible de supprimer cette publication.');
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleAddSuggestion = async (student: StudentCardItem) => {
    setFeedbackError('');
    if (!isSupabaseConfigured || !authUser) {
      setFeedbackError(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : les demandes d’amitié nécessitent Supabase.'
          : 'Connecte-toi pour ajouter un camarade.'
      );
      return;
    }

    setBusySuggestionId(student.id);
    const res = await supabaseSocialService.sendFriendRequest(student.id);
    setBusySuggestionId(null);

    if (!res.ok) {
      setFeedbackError(res.errorMessage ?? 'Impossible d’envoyer la demande.');
      return;
    }

    setSuggestions((prev) =>
      prev.map((s) =>
        s.id === student.id
          ? { ...s, friendshipId: res.data?.friendshipId, friendshipStatus: 'pending_outgoing' }
          : s
      )
    );
  };

  const quickCircles = [
    {
      label: 'Créer une story',
      icon: (
        <div className="relative">
          <Avatar
            name={`${profile.firstName} ${profile.lastName}`}
            src={profile.avatarUrl}
            size="md"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#58B9F5] text-white text-xs font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-[#1D1730]"
          >
            +
          </span>
        </div>
      ),
      action: () => {
        const el = document.getElementById('feed-post-composer-input');
        el?.focus();
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    },
    {
      label: 'Amis',
      icon: (
        <div className="w-11 h-11 rounded-full bg-[#8650CF]/15 dark:bg-[#8650CF]/25 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center">
          <Users className="w-5 h-5" />
        </div>
      ),
      action: () => onNavigate('friends'),
    },
    {
      label: 'Clubs',
      icon: (
        <div className="w-11 h-11 rounded-full bg-[#58B9F5]/15 dark:bg-[#58B9F5]/20 text-[#228AD0] dark:text-[#58B9F5] flex items-center justify-center">
          <Layers className="w-5 h-5" />
        </div>
      ),
      action: () => onNavigate('groups'),
    },
    {
      label: 'Établissements',
      icon: (
        <div className="w-11 h-11 rounded-full bg-[#F47C98]/15 dark:bg-[#F47C98]/20 text-[#D13B66] dark:text-[#F47C98] flex items-center justify-center">
          <TrendingUp className="w-5 h-5" />
        </div>
      ),
      action: () => onNavigate('future-school'),
    },
  ];

  const regionLabel =
    SENEGAL_REGIONS.find((r) => r.id === profile.regionId)?.name ?? profile.regionId;

  return (
    <div className="space-y-5">
      {/* Bannière d'accueil pleine largeur avec l'affiche officielle SCHOOLFRIENDS */}
      <section className="rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 overflow-hidden">
        {welcomePosterFailed ? (
          <div className="w-full h-44 sm:h-52 sf-gradient-primary flex flex-col items-center justify-center text-white p-6 text-center">
            <GraduationCap className="w-10 h-10 mb-2 text-[#FFD66B]" />
            <p className="font-display font-bold text-lg">SCHOOLFRIENDS</p>
            <p className="text-xs text-white/85">L’amitié commence ici !</p>
          </div>
        ) : (
          <div className="relative w-full aspect-[16/9] sm:aspect-auto sm:h-64 md:h-72 lg:h-80 overflow-hidden bg-[#FFF9FC] dark:bg-[#141020]">
            <img
              src={BRAND_ASSETS.welcomePoster}
              alt="Affiche officielle SCHOOLFRIENDS : L’amitié commence ici !"
              referrerPolicy="no-referrer"
              onError={() => setWelcomePosterFailed(true)}
              className="w-full h-full object-cover object-[center_32%] dark:brightness-90"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/70 to-transparent dark:from-[#1D1730] dark:via-[#1D1730]/75"
            />
          </div>
        )}

        <div className="px-4 sm:px-6 pb-5 pt-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9] truncate">
              {profile.declaredSchoolName} · {profile.city}, {regionLabel}
            </p>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#29233A] dark:text-white [text-wrap:balance]">
              Bonjour {profile.firstName.trim() || 'cher élève'} !{' '}
              <span className="text-[#8650CF] dark:text-[#B994F2]">Ensemble, c’est mieux.</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed max-w-2xl">
              Retrouve les actualités de ton école, découvre de nouveaux camarades et rejoins tes groupes d’entraide partout au Sénégal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="gradient"
              size="sm"
              leftIcon={<Users className="w-4 h-4" />}
              onClick={() => onNavigate('discover')}
            >
              Découvrir des amis
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Layers className="w-4 h-4" />}
              onClick={() => onNavigate('groups')}
            >
              Mes groupes
            </Button>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Colonne principale fil d'actualité */}
        <div className="lg:col-span-8 space-y-5">
          <SupabaseStatusBanner compact />

        {/* Barre de recherche rapide */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#655E7A] dark:text-[#B6ACC9] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = searchQuery.trim();
                if (onOpenDiscover) {
                  onOpenDiscover(q);
                } else {
                  onNavigate('discover');
                }
              }
            }}
            placeholder="Rechercher un élève, un lycée ou un groupe..."
            className="w-full min-h-[46px] rounded-full bg-white dark:bg-[#1D1730] pl-11 pr-28 text-sm border border-[#8650CF]/15 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40 sf-card-shadow transition-colors"
          />
          <button
            type="button"
            onClick={() => {
              const q = searchQuery.trim();
              if (onOpenDiscover) {
                onOpenDiscover(q);
              } else {
                onNavigate('discover');
              }
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] px-3.5 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-xs font-semibold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
          >
            Découvrir
          </button>
        </div>

        {/* Bandeau raccourcis (Ma story, Amis, Groupes, Tendances) */}
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-3.5 sm:p-4 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10">
          <div className="grid grid-cols-4 gap-2">
            {quickCircles.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
              >
                {item.icon}
                <span className="text-xs font-semibold text-[#29233A] dark:text-[#F9F5FF] whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Compositeur "Quoi de neuf ?" avec upload vers Storage */}
        <form
          onSubmit={handleComposerSubmit}
          className="rounded-3xl bg-white dark:bg-[#1D1730] p-4 sm:p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-3"
        >
          <div className="flex items-center gap-3">
            <Avatar
              name={`${profile.firstName} ${profile.lastName}`}
              src={profile.avatarUrl}
              size="md"
            />
            <input
              id="feed-post-composer-input"
              type="text"
              value={draftPost}
              maxLength={600}
              onChange={(e) => {
                setDraftPost(e.target.value);
                if (feedbackError) setFeedbackError('');
              }}
              placeholder="Quoi de neuf dans ton école ?"
              className="flex-1 min-h-[44px] rounded-full bg-[#FFF9FC] dark:bg-[#261E3D] px-4 text-sm border border-[#8650CF]/15 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#8650CF]/40"
            />
          </div>

          {imagePreviewUrl && (
            <div className="relative rounded-2xl overflow-hidden bg-[#F7F1FA] dark:bg-[#261E3D] border border-[#8650CF]/15">
              <img
                src={imagePreviewUrl}
                alt="Aperçu de la photo sélectionnée"
                className="w-full max-h-64 object-cover"
              />
              <button
                type="button"
                onClick={clearSelectedImage}
                aria-label="Retirer l’image choisie"
                className="absolute top-2.5 right-2.5 min-h-[34px] px-3 rounded-full bg-black/65 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-black/80 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Retirer</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 text-xs text-[#655E7A] dark:text-[#B6ACC9]">
              <label
                htmlFor="feed-post-image-input"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium cursor-pointer bg-[#F7F1FA] dark:bg-[#261E3D] text-[#29233A] dark:text-[#F9F5FF] hover:bg-[#8650CF]/15 transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#8650CF]" />
                <span>{selectedImageFile ? 'Changer la photo' : 'Photo (max 5 Mo)'}</span>
                <input
                  ref={fileInputRef}
                  id="feed-post-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className="sr-only"
                />
              </label>
              <span className="hidden sm:inline">JPG, PNG ou WebP</span>
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={publishing || !draftPost.trim()}
              rightIcon={<Send className="w-3.5 h-3.5" />}
            >
              {publishing ? 'Publication...' : 'Publier'}
            </Button>
          </div>

          {feedbackError && (
            <div
              role="alert"
              className="rounded-xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-3.5 py-2 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedbackError}</span>
            </div>
          )}
        </form>

        {/* Cartes du fil d'actualité */}
        {loadingPosts ? (
          <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
              Chargement du fil d’actualité...
            </p>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Aucune publication pour le moment
            </p>
            <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] max-w-md mx-auto">
              Sois le premier à partager une actualité scolaire positive avec tes camarades !
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={post.authorName} src={post.authorAvatar} size="md" />
                    <div className="min-w-0">
                      <h2 className="font-display font-bold text-base text-[#29233A] dark:text-white truncate">
                        {post.authorName}
                      </h2>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                        <span className="font-medium">{post.authorSchool}</span>
                        {post.authorClass && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.authorClass}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{post.createdAtLabel}</span>
                      </div>
                      <div className="mt-0.5">
                        <VerificationBadge status={post.authorVerification} compact />
                      </div>
                    </div>
                  </div>
                  {post.isOwnPost ? (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(post.id)}
                      aria-label="Supprimer ma publication"
                      title="Supprimer ma publication"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#655E7A] hover:text-[#C82854] hover:bg-[#F47C98]/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSafetyPostTarget(post)}
                      aria-label="Signaler cette publication"
                      title="Signaler cette publication"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#655E7A] hover:text-[#C82854] hover:bg-[#F47C98]/15 cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm sm:text-[15px] text-[#29233A] dark:text-[#F9F5FF] leading-relaxed">
                  {post.content}
                </p>

                {post.imageUrl && !failedPostImages[post.id] && (
                  <div className="overflow-hidden rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D]">
                    <img
                      src={post.imageUrl}
                      alt={`Publication de ${post.authorName}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedPostImages((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="w-full aspect-video object-cover"
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-[#8650CF]/10 dark:border-white/10 flex items-center justify-between text-xs font-semibold text-[#655E7A] dark:text-[#B6ACC9]">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(post)}
                    className={`min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      post.isLiked
                        ? 'text-[#D13B66] bg-[#F47C98]/15'
                        : 'hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{post.likesCount} J’aime</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!post.isOwnPost && onOpenChat && isSupabaseConfigured && authUser) {
                        onOpenChat(post.authorId);
                      } else {
                        onNavigate('messages');
                      }
                    }}
                    className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 hover:bg-[#F7F1FA] dark:hover:bg-[#261E3D] cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Écrire à l’auteur</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Colonne latérale droite (Suggestions d'amis + Mon futur établissement) */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Suggestions d’amis
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-xs font-bold text-[#8650CF] dark:text-[#B994F2] hover:underline cursor-pointer rounded-md px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
            >
              Tout voir
            </button>
          </div>

          <div className="space-y-3">
            {suggestions.length === 0 ? (
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                Découvre plus d’élèves dans l’onglet Découvrir.
              </p>
            ) : (
              suggestions.map((student) => {
                const sent = student.friendshipStatus === 'pending_outgoing';
                const busy = busySuggestionId === student.id;
                return (
                  <div key={student.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={student.fullName} src={student.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#29233A] dark:text-white truncate">
                          {student.fullName}
                        </p>
                        <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate">
                          {student.declaredSchoolName}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy || sent}
                      onClick={() => void handleAddSuggestion(student)}
                      className={`min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-75 ${
                        sent
                          ? 'bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2]'
                          : 'bg-[#8650CF] text-white hover:bg-[#6B36B8]'
                      }`}
                    >
                      {sent ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Envoyée</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Ajouter</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-3xl sf-gradient-primary text-white p-5 sf-card-shadow space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-[#FFD66B]" />
          </div>
          <h2 className="font-display font-bold text-lg">Mon futur établissement</h2>
          <p className="text-xs text-white/85 leading-relaxed">
            Tu changes bientôt de collège ou de lycée ? Découvre les élèves déjà intéressés par ton futur établissement.
          </p>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            className="!bg-white !text-[#29233A] !border-transparent"
            onClick={() => onNavigate('future-school')}
          >
            Explorer mon futur établissement
          </Button>
        </div>
      </aside>

      <SafetyModal
        open={Boolean(safetyPostTarget)}
        targetName={safetyPostTarget?.authorName ?? ''}
        targetId={safetyPostTarget?.authorId ?? ''}
        targetType="post"
        mode="report"
        onClose={() => setSafetyPostTarget(null)}
        onActionCompleted={() => void loadFeedAndSuggestions()}
      />
      </div>
    </div>
  );
};
