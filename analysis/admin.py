from django.contrib import admin

from .models import MetricWindow, PostTopic, Sentiment, Topic


@admin.register(Sentiment)
class SentimentAdmin(admin.ModelAdmin):
    list_display = ("post", "label", "score", "prob_pos", "prob_neu", "prob_neg", "model_name", "analyzed_at")
    list_filter = ("label", "model_name", "post__station")
    raw_id_fields = ("post",)
    list_select_related = ("post",)


class PostTopicInline(admin.TabularInline):
    model = PostTopic
    raw_id_fields = ("post",)
    extra = 0
    max_num = 50


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("label", "station", "window_end", "volume", "avg_sentiment", "growth")
    list_filter = ("station",)
    search_fields = ("label",)
    date_hierarchy = "window_end"
    raw_id_fields = ("previous",)
    inlines = [PostTopicInline]


@admin.register(MetricWindow)
class MetricWindowAdmin(admin.ModelAdmin):
    list_display = ("window_start", "station", "volume", "pos_count", "neu_count", "neg_count", "taxa_neg", "engagement", "avg_score")
    list_filter = ("station",)
    date_hierarchy = "window_start"

    @admin.display(description="% neg")
    def taxa_neg(self, obj):
        return f"{obj.neg_rate:.0%}"
