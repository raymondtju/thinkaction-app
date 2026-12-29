<script setup lang="ts">
import { ref, onMounted } from 'vue'
import UserPost from '../components/user-post.vue'
import PostComment from '../components/post-comment.vue'
import MentionTextarea from '../components/mention-textarea.vue'
import ProgressStoryViewer from '../components/progress-story-viewer.vue'
import { useRoute } from 'vue-router'
import { usePostStore } from '@/stores/post'
import { useCommentStore } from '@/stores/comment'
import { extractMentionUsernames } from '@/lib/mentions'

const { id: postId } = useRoute().params
const commentStore = useCommentStore()
const postStore = usePostStore()
const post = ref<any>(null)
const comments = ref<any>([])
const text = ref('')
const refetchCounts = ref<Record<string, any>>({})
const showProgressViewer = ref(false)
const activeProgressIndex = ref(0)

const sendReply = async function ({ comment }: any, commentId?: string) {
  if (!comment?.trim()) return
  text.value = ''
  const mentions = extractMentionUsernames(comment)
  const options: any = {}
  if (commentId) options.commentId = commentId
  if (mentions.length > 0) options.mentions = mentions
  await commentStore.postComment(postId as string, comment, options)
  if (!commentId) {
    comments.value = await commentStore.getComments(postId as string, {}, true)
  } else {
    refetchCounts.value[commentId] = (refetchCounts.value[commentId] ?? 0) + 1
  }
  post.value = postStore.addComment(postId as string)
}

const openProgressById = (progressId?: string) => {
  const list = post.value?.progress ?? []
  if (list.length === 0) return
  const idx = progressId ? list.findIndex((p: any) => p._id === progressId) : 0
  activeProgressIndex.value = idx >= 0 ? idx : 0
  showProgressViewer.value = true
}

const onProgressCommented = async () => {
  comments.value = await commentStore.getComments(postId as string, {}, true)
  post.value = postStore.addComment(postId as string)
}

onMounted(async () => {
  post.value = await postStore.getPostById(postId as string)
  comments.value = await commentStore.getComments(postId as string, {}, true)
})

const getUserInfo = (comment: any) => {
  return comment?.userInfo?.[0] ?? comment?.userInfo ?? {}
}

const deleteComment = (id?: string) => {
  if (id) {
    comments.value = comments.value.filter((c: any) => c._id !== id)
  }
  post.value = postStore.removeComment(postId as string)
}
</script>

<template>
  <div class="main-content-container">
    <!-- USER POSTS -->
    <UserPost
      v-if="post"
      :id="post._id"
      :user="post.userInfo"
      :user_id="post.userId"
      :category="post.categoryName"
      :caption="post.caption"
      :photos="post.photo"
      :liked-by-current="post.likedByCurrent"
      :like-count="post.likeCount"
      :comment-count="post.commentCount"
      :date_time="post.date_time"
      :created_at="post.createdDate"
      :progress="post.progress"
      @open-progress="openProgressById"
    ></UserPost>
    <div class="flex flex-row gap-1 items-end md:max-w-[600px] md:mx-auto">
      <div class="flex-grow">
        <MentionTextarea v-model="text" placeholder="Leave a comment" />
      </div>

      <button
        data-cy="submit-comment-btn"
        @click="sendReply({ comment: text })"
        class="btn btn-xs py-3 btn-primary bg-[#3D8AF7]"
      >
        KIRIM
      </button>
    </div>

    <div
      v-for="comment in comments"
      :key="comment._id"
      data-cy="comment-item"
      class="bg-white border border-slate-200 rounded-lg md:max-w-[600px] md:mx-auto"
    >
      <PostComment
        :id="comment._id"
        :full_name="getUserInfo(comment).fullname ?? getUserInfo(comment).username"
        :user-id="getUserInfo(comment)._id ?? comment.userId"
        :avatar="getUserInfo(comment).photo"
        :post-user-id="(post.userId as string)"
        :date_time="comment.createdDate"
        :post-id="(postId as string)"
        :reply-count="comment.replyCount"
        :comment="comment.message"
        :mentions="comment.mentions"
        :mentioned-users="comment.mentionedUsers"
        :progress-id="comment.progressId"
        :progress-info="comment.progressInfo"
        :replies="comment.replies ?? []"
        :refetch-count="refetchCounts[comment._id] ?? 0"
        @reply="sendReply($event, comment._id)"
        @delete="deleteComment"
        @view-progress="openProgressById"
      ></PostComment>
    </div>

    <ProgressStoryViewer
      v-if="post && post.progress && post.progress.length > 0"
      :open="showProgressViewer"
      :post-id="(postId as string)"
      :progress-list="post.progress"
      :initial-index="activeProgressIndex"
      @close="showProgressViewer = false"
      @commented="onProgressCommented"
    />
  </div>
</template>
